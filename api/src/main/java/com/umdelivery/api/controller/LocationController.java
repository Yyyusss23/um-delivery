package com.umdelivery.api.controller;

import com.umdelivery.api.entity.LocationEntity;
import com.umdelivery.api.repository.LocationRepository;
import com.umdelivery.api.repository.RouteRepository;
import com.umdelivery.core.graph.CampusGraph;
import com.umdelivery.core.model.Edge;
import com.umdelivery.api.service.PersistenceService;
import com.umdelivery.core.ds.MyHashMap;
import com.umdelivery.core.ds.MyLinkedList;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.*;
import com.umdelivery.core.ds.MyIterator;

/**
 * REST controller for location and route management.
 * REWRITTEN: Strict custom data structures.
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
     * GET /locations - Get all locations with optional filtering
     * 
     * @param q    Optional search query (filters by name)
     * @param type Optional type filter (food, academic, residential, facility,
     *             building)
     */
    @GetMapping
    public ResponseEntity<Map<String, Object>> getAllLocations(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String type) {

        List<LocationEntity> locations;

        if (q != null && !q.isEmpty()) {
            locations = locationRepository.searchByName(q);
        } else if (type != null && !type.isEmpty()) {
            locations = locationRepository.findByTypeOrdered(type);
        } else {
            locations = locationRepository.findAll();
        }

        // Manual conversion using MyLinkedList
        MyLinkedList<Map<String, Object>> locationList = new MyLinkedList<>();
        for (LocationEntity entity : locations) {
            locationList.addLast(locationToMap(entity));
        }

        // Convert to standard list for response
        List<Map<String, Object>> responseList = new ArrayList<>();
        MyIterator<Map<String, Object>> it = locationList.iterator();
        while (it.hasNext()) {
            responseList.add(it.next());
        }

        Map<String, Object> response = new HashMap<>();
        response.put("locations", responseList);
        response.put("count", responseList.size());

        return ResponseEntity.ok(response);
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
            return ResponseEntity.badRequest().body(createErrorMap("Location code is required"));
        }
        if (name == null || name.trim().isEmpty()) {
            name = code;
        }

        if (locationRepository.existsByCode(code)) {
            return ResponseEntity.badRequest().body(createErrorMap("Location already exists"));
        }

        LocationEntity entity = new LocationEntity();
        entity.setCode(code);
        entity.setName(name);
        entity.setType(type);
        entity = locationRepository.save(entity);

        Map<String, Object> response = new HashMap<>();
        response.put("message", "Location added successfully");
        response.put("location", locationToMap(entity));

        return ResponseEntity.ok(response);
    }

    /**
     * GET /locations/graph - Get adjacency list representation
     */
    @GetMapping("/graph")
    public ResponseEntity<Map<String, Object>> getGraph() {
        CampusGraph graph = persistenceService.buildGraphFromDb();

        // Use custom structures for logic
        MyHashMap<String, MyLinkedList<Map<String, Object>>> adjacencyList = new MyHashMap<>();

        MyLinkedList<String> locations = graph.getAllLocations();
        MyIterator<String> locIt = locations.iterator();
        while (locIt.hasNext()) {
            String location = locIt.next();
            MyLinkedList<Map<String, Object>> edges = new MyLinkedList<>();

            MyLinkedList<Edge> neighbors = graph.getNeighbors(location);
            if (neighbors != null) {
                MyIterator<Edge> edgeIt = neighbors.iterator();
                while (edgeIt.hasNext()) {
                    Edge edge = edgeIt.next();
                    MyHashMap<String, Object> edgeMap = new MyHashMap<>();
                    edgeMap.put("destination", edge.getDestination());
                    edgeMap.put("distance", edge.getDistance());

                    // Convert edgeMap to standard Map for the list
                    Map<String, Object> stdEdgeMap = new HashMap<>();
                    stdEdgeMap.put("destination", edge.getDestination());
                    stdEdgeMap.put("distance", edge.getDistance());

                    edges.addLast(stdEdgeMap);
                }
            }
            adjacencyList.put(location, edges);
        }

        // Convert outer MyHashMap to standard Map
        Map<String, Object> finalAdjacencyList = new HashMap<>();

        // Iterate keys of MyHashMap
        // We know MyHashMap has keySet() or entrySet() from core refactor
        MyIterator<MyHashMap.Entry<String, MyLinkedList<Map<String, Object>>>> entryIt = adjacencyList.entries()
                .iterator();
        while (entryIt.hasNext()) {
            MyHashMap.Entry<String, MyLinkedList<Map<String, Object>>> entry = entryIt.next();
            String loc = entry.getKey();
            MyLinkedList<Map<String, Object>> edgeList = entry.getValue();

            // Convert MyLinkedList to ArrayList
            List<Map<String, Object>> stdEdgeList = new ArrayList<>();
            MyIterator<Map<String, Object>> edgeListIt = edgeList.iterator();
            while (edgeListIt.hasNext()) {
                stdEdgeList.add(edgeListIt.next());
            }
            finalAdjacencyList.put(loc, stdEdgeList);
        }

        Map<String, Object> response = new HashMap<>();
        response.put("adjacencyList", finalAdjacencyList);
        response.put("locationCount", graph.getLocationCount());

        return ResponseEntity.ok(response);
    }

    private Map<String, Object> locationToMap(LocationEntity entity) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", entity.getId());
        map.put("code", entity.getCode());
        map.put("name", entity.getName());
        map.put("type", entity.getType());
        map.put("lat", entity.getLatitude()); // Added
        map.put("lng", entity.getLongitude()); // Added
        map.put("createdAt", entity.getCreatedAt());
        return map;
    }

    private Map<String, Object> createErrorMap(String message) {
        Map<String, Object> error = new HashMap<>();
        error.put("error", message);
        return error;
    }
}
