package com.umdelivery.api.controller;

import com.umdelivery.api.repository.LocationRepository;
import com.umdelivery.api.repository.OrderRepository;
import com.umdelivery.api.repository.RiderRepository;
import com.umdelivery.core.ds.MyHashMap;
import com.umdelivery.core.ds.MyHashMap.Entry;
import com.umdelivery.core.ds.MyLinkedList;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;

/**
 * REST controller for dashboard statistics.
 * Refactored to use custom data structures for logic.
 */
@RestController
@RequestMapping("/stats")
public class StatsController {

    private final OrderRepository orderRepository;
    private final RiderRepository riderRepository;
    private final LocationRepository locationRepository;

    public StatsController(OrderRepository orderRepository,
            RiderRepository riderRepository,
            LocationRepository locationRepository) {
        this.orderRepository = orderRepository;
        this.riderRepository = riderRepository;
        this.locationRepository = locationRepository;
    }

    /**
     * GET /stats - Get dashboard statistics
     */
    @GetMapping
    public ResponseEntity<Map<String, Object>> getStats() {
        // Use custom HashMap for internal data accumulation
        MyHashMap<String, Object> stats = new MyHashMap<>();

        // Order counts by status
        MyHashMap<String, Object> orderStats = new MyHashMap<>();
        orderStats.put("total", orderRepository.count());
        orderStats.put("pending", orderRepository.countByStatus("pending"));
        orderStats.put("assigned", orderRepository.countByStatus("assigned"));
        orderStats.put("delivering", orderRepository.countByStatus("delivering"));
        orderStats.put("delivered", orderRepository.countByStatus("delivered"));
        orderStats.put("cancelled", orderRepository.countByStatus("cancelled"));
        orderStats.put("failed", orderRepository.countByStatus("failed"));

        // Accumulate in main custom map
        // We can't put MyHashMap directly into MyHashMap<String, Object> if we want to
        // extract it easily
        // as a standard map later without recursive conversion.
        // But for this exercise, we will hold it as Object.
        stats.put("orders", orderStats);

        // Urgent orders count
        stats.put("urgentPending", orderRepository.countByPriorityAndStatus(1, "pending"));

        // Rider counts
        MyHashMap<String, Object> riderStats = new MyHashMap<>();
        riderStats.put("total", riderRepository.count());
        riderStats.put("available", riderRepository.countByStatus("available"));
        riderStats.put("delivering", riderRepository.countByStatus("delivering"));
        riderStats.put("offline", riderRepository.countByStatus("offline"));
        stats.put("riders", riderStats);

        // Location count
        stats.put("locations", locationRepository.count());

        // Convert to standard Java Map for JSON response
        return ResponseEntity.ok(convertMyHashMapToMap(stats));
    }

    /**
     * Helper to convert MyHashMap to java.util.Map for JSON compatibility.
     * Recursively converts nested MyHashMaps.
     */
    private Map<String, Object> convertMyHashMapToMap(MyHashMap<String, Object> myMap) {
        Map<String, Object> map = new HashMap<>();
        MyLinkedList<Entry<String, Object>> entries = myMap.entrySet();

        for (Entry<String, Object> entry : entries) {
            String key = entry.getKey();
            Object value = entry.getValue();

            if (value instanceof MyHashMap) {
                // Recursive conversion for nested maps
                @SuppressWarnings("unchecked")
                MyHashMap<String, Object> nested = (MyHashMap<String, Object>) value;
                map.put(key, convertMyHashMapToMap(nested));
            } else {
                map.put(key, value);
            }
        }
        return map;
    }
}
