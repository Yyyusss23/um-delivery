package com.umdelivery.api.service;

import com.umdelivery.api.entity.LocationEntity;
import com.umdelivery.api.repository.LocationRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;
import org.springframework.http.*;
import org.springframework.transaction.annotation.Transactional;

import java.util.logging.Logger;

/**
 * Service for ingesting campus locations from OpenStreetMap via Overpass API.
 * Admin-triggered only, never called on startup.
 */
@Service
public class OsmLocationService {

    private static final Logger logger = Logger.getLogger(OsmLocationService.class.getName());

    private final LocationRepository locationRepository;
    private final com.umdelivery.api.repository.OrderRepository orderRepository;
    private final com.umdelivery.api.repository.RatingRepository ratingRepository;
    private final com.umdelivery.api.repository.BidRepository bidRepository;
    private final com.umdelivery.api.repository.DriverRepository driverRepository;
    private final com.umdelivery.api.repository.DispatchEventRepository dispatchEventRepository;
    private final com.umdelivery.api.repository.RouteRepository routeRepository;
    private final RestTemplate restTemplate;
    private final ObjectMapper objectMapper;

    @Value("${mapping.overpass.url:https://overpass-api.de/api/interpreter}")
    private String overpassUrl;

    @Value("${mapping.overpass.timeout-seconds:90}")
    private int overpassTimeout;

    @Value("${mapping.um.bbox.south:3.1100}")
    private double bboxSouth;

    @Value("${mapping.um.bbox.west:101.6450}")
    private double bboxWest;

    @Value("${mapping.um.bbox.north:3.1300}")
    private double bboxNorth;

    @Value("${mapping.um.bbox.east:101.6650}")
    private double bboxEast;

    public OsmLocationService(
            LocationRepository locationRepository,
            com.umdelivery.api.repository.OrderRepository orderRepository,
            com.umdelivery.api.repository.RatingRepository ratingRepository,
            com.umdelivery.api.repository.BidRepository bidRepository,
            com.umdelivery.api.repository.DriverRepository driverRepository,
            com.umdelivery.api.repository.DispatchEventRepository dispatchEventRepository,
            com.umdelivery.api.repository.RouteRepository routeRepository) {
        this.locationRepository = locationRepository;
        this.orderRepository = orderRepository;
        this.ratingRepository = ratingRepository;
        this.bidRepository = bidRepository;
        this.driverRepository = driverRepository;
        this.dispatchEventRepository = dispatchEventRepository;
        this.routeRepository = routeRepository;
        this.restTemplate = new RestTemplate();
        this.objectMapper = new ObjectMapper();
    }

    @jakarta.annotation.PostConstruct
    public void init() {
        org.springframework.http.client.SimpleClientHttpRequestFactory factory = new org.springframework.http.client.SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(overpassTimeout * 1000);
        factory.setReadTimeout(overpassTimeout * 1000);
        this.restTemplate.setRequestFactory(factory);
    }

    /**
     * Sync locations from Overpass API.
     * Returns summary of inserted/updated/skipped counts.
     * 
     * @param clearBeforeSync If true, deletes all existing locations before
     *                        syncing.
     */
    // Transactional annotation removed here to allow clearDatabase() to commit
    // independently
    public SyncResult syncFromOverpass(boolean clearBeforeSync) {
        logger.info("Starting Overpass sync for UM campus... (Clear previous: " + clearBeforeSync + ")");

        if (clearBeforeSync) {
            try {
                clearDatabase();
            } catch (Exception e) {
                logger.severe("Failed to clear database: " + e.getMessage());
                throw new RuntimeException("Failed to clear database: " + e.getMessage(), e);
            }
        }

        SyncResult result = new SyncResult();

        try {
            String query = buildOverpassQuery();
            String responseBody = callOverpassApi(query);

            if (responseBody == null) {
                result.error = "Failed to fetch from Overpass API";
                return result;
            }

            JsonNode root = objectMapper.readTree(responseBody);
            JsonNode elements = root.get("elements");

            if (elements == null || !elements.isArray()) {
                result.error = "No elements in Overpass response";
                return result;
            }

            for (JsonNode element : elements) {
                processElement(element, result);
            }

            logger.info(String.format("Overpass sync complete: %d inserted, %d updated, %d skipped",
                    result.inserted, result.updated, result.skipped));

        } catch (Exception e) {
            logger.severe("Overpass sync failed: " + e.getMessage());
            result.error = "Sync failed: " + e.getMessage();
        }

        return result;
    }

    @Transactional(propagation = org.springframework.transaction.annotation.Propagation.REQUIRES_NEW)
    protected void clearDatabase() {
        // 1. Unlink drivers from locations (set currentLocation = null)
        logger.info("Unlinking drivers from locations...");
        Iterable<com.umdelivery.api.entity.DriverEntity> drivers = driverRepository.findAll();
        for (com.umdelivery.api.entity.DriverEntity driver : drivers) {
            if (driver.getCurrentLocation() != null) {
                driver.setCurrentLocation(null);
            }
        }
        driverRepository.saveAll(drivers);

        // 2. Delete Dispatch Events (reference Orders)
        logger.info("Deleting all dispatch events...");
        dispatchEventRepository.deleteAllInBatch();

        // 3. Delete Bids (reference Orders)
        logger.info("Deleting all bids...");
        bidRepository.deleteAllInBatch();

        // 4. Delete Ratings (reference Orders)
        logger.info("Deleting all ratings...");
        ratingRepository.deleteAllInBatch();

        // 5. Delete Orders (reference Locations)
        logger.info("Deleting all orders...");
        orderRepository.deleteAllInBatch();

        // 6. Delete Routes (reference Locations)
        logger.info("Deleting all routes...");
        routeRepository.deleteAllInBatch();

        // 7. Delete Locations
        logger.info("Deleting all locations...");
        locationRepository.deleteAllInBatch();

        logger.info("Database cleaned successfully.");
    }

    /**
     * Build Overpass QL query for UM campus.
     */
    private String buildOverpassQuery() {
        // Query buildings and amenities within UM bounding box that have names
        // Use Locale.US to ensure dot decimals
        return String.format(java.util.Locale.US, """
                [out:json][timeout:%d];
                (
                  node["name"](%.4f,%.4f,%.4f,%.4f);
                  way["building"]["name"](%.4f,%.4f,%.4f,%.4f);
                  way["amenity"]["name"](%.4f,%.4f,%.4f,%.4f);
                  relation["building"]["name"](%.4f,%.4f,%.4f,%.4f);
                );
                out center;
                """,
                overpassTimeout,
                bboxSouth, bboxWest, bboxNorth, bboxEast,
                bboxSouth, bboxWest, bboxNorth, bboxEast,
                bboxSouth, bboxWest, bboxNorth, bboxEast,
                bboxSouth, bboxWest, bboxNorth, bboxEast);
    }

    /**
     * Call Overpass API.
     */
    private String callOverpassApi(String query) {
        try {
            // Use URI builder to handle encoding correctly and avoid double-encoding by
            // RestTemplate
            java.net.URI uri = org.springframework.web.util.UriComponentsBuilder
                    .fromHttpUrl(overpassUrl)
                    .queryParam("data", query)
                    .build()
                    .toUri();

            HttpHeaders headers = new HttpHeaders();
            headers.set("User-Agent", "UM-Delivery-App/1.0");

            ResponseEntity<String> response = restTemplate.exchange(
                    uri, HttpMethod.GET, new HttpEntity<>(headers), String.class);

            if (response.getStatusCode().is2xxSuccessful()) {
                return response.getBody();
            }

            logger.warning("Overpass returned: " + response.getStatusCode());
            throw new RuntimeException("Overpass returned status: " + response.getStatusCode());

        } catch (Exception e) {
            logger.severe("Overpass API call failed: " + e.getMessage());
            throw new RuntimeException(e.getMessage());
        }
    }

    /**
     * Process a single OSM element.
     */
    private void processElement(JsonNode element, SyncResult result) {
        try {
            String osmType = element.has("type") ? element.get("type").asText() : null;
            Long osmId = element.has("id") ? element.get("id").asLong() : null;

            if (osmType == null || osmId == null) {
                result.skipped++;
                return;
            }

            // Get coordinates
            Double lat = null, lng = null;
            if (element.has("lat") && element.has("lon")) {
                lat = element.get("lat").asDouble();
                lng = element.get("lon").asDouble();
            } else if (element.has("center")) {
                JsonNode center = element.get("center");
                lat = center.get("lat").asDouble();
                lng = center.get("lon").asDouble();
            }

            if (lat == null || lng == null) {
                result.skipped++;
                return;
            }

            // Get tags
            JsonNode tags = element.get("tags");
            if (tags == null) {
                result.skipped++;
                return;
            }

            // Extract name
            String name = extractName(tags);
            if (name == null || name.isEmpty()) {
                result.skipped++;
                return;
            }

            // Determine type
            String type = determineType(tags);

            // Generate code from OSM ID
            String code = osmType.toUpperCase().charAt(0) + "-" + osmId;

            // Check if exists
            LocationEntity existing = locationRepository.findByOsmId(osmId).orElse(null);

            if (existing != null) {
                // Update
                existing.setName(name);
                existing.setType(type);
                existing.setLatitude(lat);
                existing.setLongitude(lng);
                existing.setTagsJson(tags.toString());
                locationRepository.save(existing);
                result.updated++;
            } else {
                // Insert
                LocationEntity loc = new LocationEntity();
                loc.setCode(code);
                loc.setName(name);
                loc.setType(type);
                loc.setLatitude(lat);
                loc.setLongitude(lng);
                loc.setOsmType(osmType);
                loc.setOsmId(osmId);
                loc.setTagsJson(tags.toString());
                locationRepository.save(loc);
                result.inserted++;
            }

        } catch (Exception e) {
            logger.warning("Failed to process element: " + e.getMessage());
            result.skipped++;
        }
    }

    /**
     * Extract display name from OSM tags.
     */
    private String extractName(JsonNode tags) {
        // Priority: name > name:en > ref
        if (tags.has("name")) {
            return tags.get("name").asText();
        }
        if (tags.has("name:en")) {
            return tags.get("name:en").asText();
        }
        if (tags.has("ref")) {
            return tags.get("ref").asText();
        }
        return null;
    }

    /**
     * Determine location type from OSM tags.
     */
    private String determineType(JsonNode tags) {
        String name = tags.has("name") ? tags.get("name").asText().toLowerCase() : "";

        // Check amenity tag
        if (tags.has("amenity")) {
            String amenity = tags.get("amenity").asText();
            if (amenity.equals("university") || amenity.equals("college")) {
                return "academic";
            }
            if (amenity.equals("restaurant") || amenity.equals("cafe") || amenity.equals("fast_food")) {
                return "food";
            }
            if (amenity.equals("library")) {
                return "facility";
            }
        }

        // Check building tag
        if (tags.has("building")) {
            String building = tags.get("building").asText();
            if (building.equals("dormitory") || building.equals("residential") ||
                    name.contains("kolej") || name.contains("kk")) {
                return "residential";
            }
            if (building.equals("university") || building.equals("school")) {
                return "academic";
            }
        }

        // Check name patterns
        if (name.contains("fakulti") || name.contains("faculty")) {
            return "academic";
        }
        if (name.contains("perpustakaan") || name.contains("library")) {
            return "facility";
        }
        if (name.contains("kolej kediaman") || name.contains("residential")) {
            return "residential";
        }
        if (name.contains("kafeteria") || name.contains("cafe") || name.contains("kantin")) {
            return "food";
        }

        return "building";
    }

    /**
     * Result object for sync operation.
     */
    public static class SyncResult {
        public int inserted = 0;
        public int updated = 0;
        public int skipped = 0;
        public String error = null;

        public boolean isSuccess() {
            return error == null;
        }

        public int getTotal() {
            return inserted + updated + skipped;
        }
    }
}
