package com.umdelivery.api.controller;

import com.umdelivery.api.entity.LocationEntity;
import com.umdelivery.api.entity.RouteEntity;
import com.umdelivery.api.repository.LocationRepository;
import com.umdelivery.api.repository.RouteRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.*;

/**
 * REST controller for route management.
 */
@RestController
@RequestMapping("/routes")
public class RouteController {

    private final RouteRepository routeRepository;
    private final LocationRepository locationRepository;

    public RouteController(RouteRepository routeRepository, LocationRepository locationRepository) {
        this.routeRepository = routeRepository;
        this.locationRepository = locationRepository;
    }

    /**
     * GET /routes - Get all routes
     */
    @GetMapping
    public ResponseEntity<Map<String, Object>> getAllRoutes() {
        List<RouteEntity> routes = routeRepository.findAllWithLocations();
        List<Map<String, Object>> routeList = routes.stream()
                .map(this::routeToMap)
                .toList();

        return ResponseEntity.ok(Map.of(
                "routes", routeList,
                "count", routeList.size()));
    }

    /**
     * POST /routes - Add a new route (undirected)
     */
    @PostMapping
    public ResponseEntity<Map<String, Object>> addRoute(@RequestBody Map<String, Object> request) {
        String fromCode = (String) request.get("from");
        String toCode = (String) request.get("to");
        Integer distance = (Integer) request.get("distance");

        if (fromCode == null || toCode == null || distance == null) {
            return ResponseEntity.badRequest().body(Map.of("error", "from, to, and distance are required"));
        }
        if (distance <= 0) {
            return ResponseEntity.badRequest().body(Map.of("error", "Distance must be positive"));
        }

        LocationEntity fromLocation = locationRepository.findByCode(fromCode)
                .orElseThrow(() -> new IllegalArgumentException("From location not found: " + fromCode));
        LocationEntity toLocation = locationRepository.findByCode(toCode)
                .orElseThrow(() -> new IllegalArgumentException("To location not found: " + toCode));

        RouteEntity route = new RouteEntity();
        route.setFromLocation(fromLocation);
        route.setToLocation(toLocation);
        route.setDistanceM(distance);
        route = routeRepository.save(route);

        return ResponseEntity.ok(Map.of(
                "message", "Route added successfully (bidirectional)",
                "route", routeToMap(route)));
    }

    private Map<String, Object> routeToMap(RouteEntity entity) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", entity.getId());
        map.put("from", entity.getFromLocation().getCode());
        map.put("to", entity.getToLocation().getCode());
        map.put("distance", entity.getDistanceM());
        map.put("createdAt", entity.getCreatedAt());
        return map;
    }
}
