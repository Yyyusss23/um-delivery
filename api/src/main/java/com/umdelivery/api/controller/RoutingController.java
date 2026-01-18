package com.umdelivery.api.controller;

import com.umdelivery.api.service.RoutingService;
import com.umdelivery.api.service.RoutingService.RouteResponse;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;

/**
 * REST controller for routing requests.
 * Proxies to ORS via backend (never exposes API key to frontend).
 */
@RestController
@RequestMapping("/route")
public class RoutingController {

    private final RoutingService routingService;

    public RoutingController(RoutingService routingService) {
        this.routingService = routingService;
    }

    /**
     * Get route between two points.
     * 
     * @param startLat Start latitude
     * @param startLng Start longitude
     * @param endLat   End latitude
     * @param endLng   End longitude
     * @param profile  Routing profile (driving-car, cycling-regular, foot-walking)
     * @return Route GeoJSON with distance and duration
     */
    @GetMapping
    public ResponseEntity<Map<String, Object>> getRoute(
            @RequestParam double startLat,
            @RequestParam double startLng,
            @RequestParam double endLat,
            @RequestParam double endLng,
            @RequestParam(defaultValue = "driving-car") String profile) {

        RouteResponse response = routingService.getRoute(startLat, startLng, endLat, endLng, profile);

        Map<String, Object> result = new HashMap<>();

        if (response.isSuccess()) {
            result.put("success", true);
            result.put("geojson", response.getGeojson());
            result.put("distanceMeters", response.getDistanceMeters());
            result.put("durationSeconds", response.getDurationSeconds());
            result.put("profile", response.getProfile());
            result.put("isFallback", response.isFallback());
            result.put("cacheHit", response.isCacheHit());
            return ResponseEntity.ok(result);
        } else {
            result.put("success", false);
            result.put("error", response.getError());
            return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE).body(result);
        }
    }
}
