package com.umdelivery.api.controller;

import com.umdelivery.api.entity.LocationEntity;
import com.umdelivery.api.entity.RouteEntity;
import com.umdelivery.api.repository.LocationRepository;
import com.umdelivery.api.repository.RouteRepository;
import com.umdelivery.core.ds.MyLinkedList;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.*;
import com.umdelivery.core.ds.MyIterator;

/**
 * REST controller for route management.
 * REWRITTEN: Strict custom data structures.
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

        // Use custom list for logic
        MyLinkedList<Map<String, Object>> routeListWrapper = new MyLinkedList<>();
        for (RouteEntity route : routes) {
            routeListWrapper.addLast(routeToMap(route));
        }

        // Convert to standard list for response
        List<Map<String, Object>> responseList = new ArrayList<>();
        MyIterator<Map<String, Object>> it = routeListWrapper.iterator();
        while (it.hasNext()) {
            responseList.add(it.next());
        }

        Map<String, Object> response = new HashMap<>();
        response.put("routes", responseList);
        response.put("count", responseList.size());

        return ResponseEntity.ok(response);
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
            return ResponseEntity.badRequest().body(createError("from, to, and distance are required"));
        }
        if (distance <= 0) {
            return ResponseEntity.badRequest().body(createError("Distance must be positive"));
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

        Map<String, Object> response = new HashMap<>();
        response.put("message", "Route added successfully (bidirectional)");
        response.put("route", routeToMap(route));

        return ResponseEntity.ok(response);
    }

    private Map<String, Object> routeToMap(RouteEntity entity) {
        Map<String, Object> map = new LinkedHashMap<>(); // keeping order
        map.put("id", entity.getId());
        map.put("from", entity.getFromLocation().getCode());
        map.put("to", entity.getToLocation().getCode());
        map.put("distance", entity.getDistanceM());
        map.put("createdAt", entity.getCreatedAt());
        return map;
    }

    private Map<String, Object> createError(String message) {
        Map<String, Object> map = new HashMap<>();
        map.put("error", message);
        return map;
    }
}
