package com.umdelivery.api.controller;

import com.umdelivery.api.repository.LocationRepository;
import com.umdelivery.api.repository.OrderRepository;
import com.umdelivery.api.repository.RiderRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.*;

/**
 * REST controller for dashboard statistics.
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
        Map<String, Object> stats = new LinkedHashMap<>();

        // Order counts by status
        stats.put("orders", Map.of(
                "total", orderRepository.count(),
                "pending", orderRepository.countByStatus("pending"),
                "assigned", orderRepository.countByStatus("assigned"),
                "delivering", orderRepository.countByStatus("delivering"),
                "delivered", orderRepository.countByStatus("delivered"),
                "cancelled", orderRepository.countByStatus("cancelled")));

        // Urgent orders count (priority = 1)
        stats.put("urgentPending", orderRepository.countByPriorityAndStatus(1, "pending"));

        // Rider counts
        stats.put("riders", Map.of(
                "total", riderRepository.count(),
                "available", riderRepository.countByStatus("available"),
                "delivering", riderRepository.countByStatus("delivering"),
                "offline", riderRepository.countByStatus("offline")));

        // Location count
        stats.put("locations", locationRepository.count());

        return ResponseEntity.ok(stats);
    }
}
