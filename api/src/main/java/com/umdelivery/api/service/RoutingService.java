package com.umdelivery.api.service;

import com.umdelivery.api.entity.RouteCacheEntity;
import com.umdelivery.api.repository.RouteCacheRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;
import org.springframework.http.*;

import java.time.OffsetDateTime;
import java.util.Optional;
import java.util.logging.Logger;

/**
 * Routing service that proxies requests to OpenRouteService (ORS).
 * Implements DB caching, profile fallback, and rate limit protection.
 */
@Service
public class RoutingService {

    private static final Logger logger = Logger.getLogger(RoutingService.class.getName());

    private final RouteCacheRepository cacheRepository;
    private final RestTemplate restTemplate;
    private final ObjectMapper objectMapper;

    @Value("${routing.ors.api-key:}")
    private String orsApiKey;

    @Value("${routing.ors.base-url:https://api.openrouteservice.org/v2}")
    private String orsBaseUrl;

    @Value("${routing.ors.timeout-seconds:8}")
    private int orsTimeoutSeconds;

    @Value("${routing.cache.ttl-days:14}")
    private int cacheTtlDays;

    @Value("${routing.cache.coordinate-precision:4}")
    private int coordinatePrecision;

    // Fallback profile chain: car -> cycling -> walking
    private static final String[] PROFILE_FALLBACK_CHAIN = {
            "driving-car",
            "cycling-regular",
            "foot-walking"
    };

    public RoutingService(RouteCacheRepository cacheRepository) {
        this.cacheRepository = cacheRepository;
        this.restTemplate = new RestTemplate();
        this.objectMapper = new ObjectMapper();
    }

    /**
     * Get route between two points with caching and fallback.
     */
    public RouteResponse getRoute(double startLat, double startLng, double endLat, double endLng,
            String requestedProfile) {
        // Validate coordinates
        if (!isValidCoordinate(startLat, startLng) || !isValidCoordinate(endLat, endLng)) {
            return RouteResponse.error("Invalid coordinates");
        }

        // Normalize profile
        String profile = normalizeProfile(requestedProfile);

        // Generate cache key with rounded coordinates
        String cacheKey = generateCacheKey(profile, startLat, startLng, endLat, endLng);

        // Check cache first
        Optional<RouteCacheEntity> cached = cacheRepository.findValidCache(cacheKey, OffsetDateTime.now());
        if (cached.isPresent()) {
            logger.info("Cache HIT for route: " + cacheKey);
            return RouteResponse.fromCache(cached.get());
        }

        logger.info("Cache MISS for route: " + cacheKey);

        // Lazy cleanup: delete expired entries occasionally
        lazyCleanup();

        // Try to get route from ORS with fallback chain
        return fetchRouteWithFallback(startLat, startLng, endLat, endLng, profile);
    }

    /**
     * Fetch route from ORS with profile fallback chain.
     */
    private RouteResponse fetchRouteWithFallback(double startLat, double startLng, double endLat, double endLng,
            String preferredProfile) {
        // Build fallback chain starting with preferred profile
        String[] profilesToTry = buildProfileChain(preferredProfile);

        for (String profile : profilesToTry) {
            try {
                RouteResponse response = callOrsApi(startLat, startLng, endLat, endLng, profile);
                if (response.isSuccess()) {
                    // Cache successful response
                    cacheRoute(response, profile, startLat, startLng, endLat, endLng, false);
                    return response;
                }
            } catch (Exception e) {
                logger.warning("ORS call failed for profile " + profile + ": " + e.getMessage());
            }
        }

        // All profiles failed - return straight-line fallback
        logger.warning("All ORS profiles failed, returning straight-line fallback");
        return createStraightLineFallback(startLat, startLng, endLat, endLng);
    }

    @jakarta.annotation.PostConstruct
    public void init() {
        // Set timeout on RestTemplate
        org.springframework.http.client.SimpleClientHttpRequestFactory factory = new org.springframework.http.client.SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(orsTimeoutSeconds * 1000);
        factory.setReadTimeout(orsTimeoutSeconds * 1000);
        this.restTemplate.setRequestFactory(factory);
    }

    /**
     * Call ORS Directions API.
     */
    private RouteResponse callOrsApi(double startLat, double startLng, double endLat, double endLng, String profile) {
        if (orsApiKey == null || orsApiKey.isEmpty()) {
            logger.severe("ORS_API_KEY not configured!");
            return RouteResponse.error("Routing service not configured");
        }

        String url = String.format("%s/directions/%s?start=%f,%f&end=%f,%f",
                orsBaseUrl, profile, startLng, startLat, endLng, endLat);

        HttpHeaders headers = new HttpHeaders();
        headers.set("Authorization", orsApiKey);
        headers.set("Accept", "application/json, application/geo+json");

        try {
            ResponseEntity<String> response = restTemplate.exchange(
                    url, HttpMethod.GET, new HttpEntity<>(headers), String.class);

            if (response.getStatusCode().is2xxSuccessful() && response.getBody() != null) {
                return parseOrsResponse(response.getBody(), profile);
            } else {
                logger.warning("ORS returned status: " + response.getStatusCode() + " body: " + response.getBody());
                return RouteResponse.error("ORS returned status: " + response.getStatusCode());
            }
        } catch (Exception e) {
            // Log FULL exception stack trace for debugging
            logger.log(java.util.logging.Level.WARNING, "ORS API call failed", e);
            // Return error but do not throw, so fallback can be attempted
            return RouteResponse.error("Routing unavailable: " + e.getMessage());
        }
    }

    /**
     * Parse ORS GeoJSON response.
     */
    private RouteResponse parseOrsResponse(String responseBody, String profile) {
        try {
            JsonNode root = objectMapper.readTree(responseBody);
            JsonNode features = root.get("features");

            if (features != null && features.isArray() && features.size() > 0) {
                JsonNode feature = features.get(0);
                JsonNode geometry = feature.get("geometry");
                JsonNode properties = feature.get("properties");
                JsonNode summary = properties != null ? properties.get("summary") : null;

                double distance = summary != null && summary.has("distance") ? summary.get("distance").asDouble() : 0;
                double duration = summary != null && summary.has("duration") ? summary.get("duration").asDouble() : 0;

                return RouteResponse.success(
                        geometry.toString(),
                        distance,
                        duration,
                        profile,
                        false);
            }
            return RouteResponse.error("No route found in ORS response");
        } catch (Exception e) {
            logger.warning("Failed to parse ORS response: " + e.getMessage());
            return RouteResponse.error("Failed to parse routing response");
        }
    }

    /**
     * Create straight-line fallback when all routing fails.
     */
    private RouteResponse createStraightLineFallback(double startLat, double startLng, double endLat, double endLng) {
        try {
            ObjectNode geometry = objectMapper.createObjectNode();
            geometry.put("type", "LineString");
            ArrayNode coordinates = geometry.putArray("coordinates");
            coordinates.add(objectMapper.createArrayNode().add(startLng).add(startLat));
            coordinates.add(objectMapper.createArrayNode().add(endLng).add(endLat));

            // Haversine distance
            double distance = haversineDistance(startLat, startLng, endLat, endLng);
            double duration = distance / 1.4; // ~5km/h walking speed

            RouteResponse response = RouteResponse.success(
                    geometry.toString(),
                    distance,
                    duration,
                    "straight-line",
                    true);

            // Cache fallback with shorter TTL (10 minutes)
            cacheRoute(response, "straight-line", startLat, startLng, endLat, endLng, true);

            return response;
        } catch (Exception e) {
            return RouteResponse.error("Failed to create fallback route");
        }
    }

    /**
     * Cache route in database.
     */
    private void cacheRoute(RouteResponse response, String profile, double startLat, double startLng, double endLat,
            double endLng, boolean isFallback) {
        try {
            String cacheKey = generateCacheKey(profile, startLat, startLng, endLat, endLng);

            RouteCacheEntity entity = new RouteCacheEntity();
            entity.setCacheKey(cacheKey);
            entity.setProfile(profile);
            entity.setStartLat(roundCoordinate(startLat));
            entity.setStartLng(roundCoordinate(startLng));
            entity.setEndLat(roundCoordinate(endLat));
            entity.setEndLng(roundCoordinate(endLng));
            entity.setGeojson(response.getGeojson());
            entity.setDistanceMeters(response.getDistanceMeters());
            entity.setDurationSeconds(response.getDurationSeconds());
            entity.setIsFallback(isFallback);

            // Fallback routes get shorter TTL
            int ttlDays = isFallback ? 1 : cacheTtlDays;
            entity.setExpiresAt(OffsetDateTime.now().plusDays(ttlDays));

            cacheRepository.save(entity);
            logger.info("Cached route: " + cacheKey + " (TTL: " + ttlDays + " days)");
        } catch (Exception e) {
            logger.warning("Failed to cache route: " + e.getMessage());
        }
    }

    /**
     * Lazy cleanup of expired cache entries.
     * Only runs occasionally to avoid DB overhead.
     */
    private void lazyCleanup() {
        try {
            long count = cacheRepository.countAll();
            // Only cleanup if table has grown significantly
            if (count > 1000 && Math.random() < 0.1) {
                int deleted = cacheRepository.deleteExpiredEntries(OffsetDateTime.now());
                if (deleted > 0) {
                    logger.info("Lazy cleanup: deleted " + deleted + " expired routes");
                }
            }
        } catch (Exception e) {
            // Silent fail - cleanup is optional
        }
    }

    private String generateCacheKey(String profile, double startLat, double startLng, double endLat, double endLng) {
        return String.format("%s|%.4f|%.4f|%.4f|%.4f",
                profile,
                roundCoordinate(startLat),
                roundCoordinate(startLng),
                roundCoordinate(endLat),
                roundCoordinate(endLng));
    }

    private double roundCoordinate(double coord) {
        double factor = Math.pow(10, coordinatePrecision);
        return Math.round(coord * factor) / factor;
    }

    private String[] buildProfileChain(String preferredProfile) {
        if (preferredProfile.equals("foot-walking")) {
            return new String[] { "foot-walking" };
        } else if (preferredProfile.equals("cycling-regular")) {
            return new String[] { "cycling-regular", "foot-walking" };
        }
        return PROFILE_FALLBACK_CHAIN;
    }

    private String normalizeProfile(String profile) {
        if (profile == null || profile.isEmpty()) {
            return "driving-car";
        }
        return profile.toLowerCase().replace("_", "-");
    }

    private boolean isValidCoordinate(double lat, double lng) {
        return lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180;
    }

    private double haversineDistance(double lat1, double lng1, double lat2, double lng2) {
        double R = 6371000; // Earth radius in meters
        double dLat = Math.toRadians(lat2 - lat1);
        double dLng = Math.toRadians(lng2 - lng1);
        double a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
                Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2)) *
                        Math.sin(dLng / 2) * Math.sin(dLng / 2);
        double c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return R * c;
    }

    /**
     * Response object for routing results.
     */
    public static class RouteResponse {
        private boolean success;
        private String geojson;
        private Double distanceMeters;
        private Double durationSeconds;
        private String profile;
        private boolean isFallback;
        private boolean cacheHit;
        private String error;

        public static RouteResponse success(String geojson, double distance, double duration, String profile,
                boolean isFallback) {
            RouteResponse r = new RouteResponse();
            r.success = true;
            r.geojson = geojson;
            r.distanceMeters = distance;
            r.durationSeconds = duration;
            r.profile = profile;
            r.isFallback = isFallback;
            r.cacheHit = false;
            return r;
        }

        public static RouteResponse fromCache(RouteCacheEntity cached) {
            RouteResponse r = new RouteResponse();
            r.success = true;
            r.geojson = cached.getGeojson();
            r.distanceMeters = cached.getDistanceMeters();
            r.durationSeconds = cached.getDurationSeconds();
            r.profile = cached.getProfile();
            r.isFallback = cached.getIsFallback() != null && cached.getIsFallback();
            r.cacheHit = true;
            return r;
        }

        public static RouteResponse error(String message) {
            RouteResponse r = new RouteResponse();
            r.success = false;
            r.error = message;
            return r;
        }

        // Getters
        public boolean isSuccess() {
            return success;
        }

        public String getGeojson() {
            return geojson;
        }

        public Double getDistanceMeters() {
            return distanceMeters;
        }

        public Double getDurationSeconds() {
            return durationSeconds;
        }

        public String getProfile() {
            return profile;
        }

        public boolean isFallback() {
            return isFallback;
        }

        public boolean isCacheHit() {
            return cacheHit;
        }

        public String getError() {
            return error;
        }
    }
}
