package com.umdelivery.api.controller;

import com.umdelivery.api.entity.LocationEntity;
import com.umdelivery.api.entity.RouteEntity;
import com.umdelivery.api.repository.LocationRepository;
import com.umdelivery.api.repository.RouteRepository;
import com.umdelivery.core.graph.CampusGraph;
import com.umdelivery.core.model.Edge;
import com.umdelivery.api.service.PersistenceService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.*;

/**
 * REST controller for location and route management.
 */
@RestController
@RequestMapping("/locations")
public class LocationController {

    private final LocationRepository locationRepository;
    private final RouteRepository routeRepository;
    private final PersistenceService persistenceService;

    public LocationController(LocationRepository locationRepository,
            RouteRepository routeRepository,
            PersistenceService persistenceService) {
        this.locationRepository = locationRepository;
        this.routeRepository = routeRepository;
        this.persistenceService = persistenceService;
    }

    /**
     * GET /locations - Get all locations
     */
    @GetMapping
    public ResponseEntity<Map<String, Object>> getAllLocations() {
        List<LocationEntity> locations = locationRepository.findAll();
        List<Map<String, Object>> locationList = locations.stream()
                .map(this::locationToMap)
                .toList();

        return ResponseEntity.ok(Map.of(
                "locations", locationList,
                "count", locationList.size()));
    }

    /**
     * POST /locations - Add a new location
     */
    @PostMapping
    public ResponseEntity<Map<String, Object>> addLocation(@RequestBody Map<String, String> request) {
        String code = request.get("code");
        String name = request.get("name");
        String type = request.getOrDefault("type", "general");

        if (code == null || code.trim().isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Location code is required"));
        }
        if (name == null || name.trim().isEmpty()) {
            name = code; // Default name to code
        }

        if (locationRepository.existsByCode(code)) {
            return ResponseEntity.badRequest().body(Map.of("error", "Location already exists"));
        }

        LocationEntity entity = new LocationEntity();
        entity.setCode(code);
        entity.setName(name);
        entity.setType(type);
        entity = locationRepository.save(entity);

        return ResponseEntity.ok(Map.of(
                "message", "Location added successfully",
                "location", locationToMap(entity)));
    }

    /**
     * GET /locations/graph - Get adjacency list representation
     */
    @GetMapping("/graph")
    public ResponseEntity<Map<String, Object>> getGraph() {
        CampusGraph graph = persistenceService.buildGraphFromDb();

        Map<String, List<Map<String, Object>>> adjacencyList = new HashMap<>();
        for (String location : graph.getAllLocations()) {
            List<Map<String, Object>> edges = new ArrayList<>();
            for (Edge edge : graph.getNeighbors(location)) {
                edges.add(Map.of(
                        "destination", edge.getDestination(),
                        "distance", edge.getDistance()));
            }
            adjacencyList.put(location, edges);
        }

        return ResponseEntity.ok(Map.of(
                "adjacencyList", adjacencyList,
                "locationCount", graph.getLocationCount()));
    }

    private Map<String, Object> locationToMap(LocationEntity entity) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", entity.getId());
        map.put("code", entity.getCode());
        map.put("name", entity.getName());
        map.put("type", entity.getType());
        map.put("createdAt", entity.getCreatedAt());
        return map;
    }
}
