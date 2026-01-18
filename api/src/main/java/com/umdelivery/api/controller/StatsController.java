package com.umdelivery.api.controller;

import com.umdelivery.api.service.PersistenceService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/stats")
public class StatsController {

    private final PersistenceService persistenceService;
    private final com.umdelivery.api.service.CurrentUserService currentUserService;

    @Autowired
    public StatsController(PersistenceService persistenceService,
            com.umdelivery.api.service.CurrentUserService currentUserService) {
        this.persistenceService = persistenceService;
        this.currentUserService = currentUserService;
    }

    /**
     * Root endpoint for general dashboard summary.
     * Keeps backward compatibility with existing frontend.
     */
    @GetMapping
    public org.springframework.http.ResponseEntity<Map<String, Object>> getStats() {
        if (!currentUserService.isAdmin()) {
            return org.springframework.http.ResponseEntity.status(403).body(Map.of("error", "Access denied"));
        }
        return org.springframework.http.ResponseEntity.ok(persistenceService.getSummaryStats());
    }

    @GetMapping("/revenue")
    public org.springframework.http.ResponseEntity<Object> getRevenueStats() {
        if (!currentUserService.isAdmin()) {
            return org.springframework.http.ResponseEntity.status(403).body(Map.of("error", "Access denied"));
        }
        return org.springframework.http.ResponseEntity.ok(persistenceService.getRevenueStats());
    }

    @GetMapping("/activity")
    public org.springframework.http.ResponseEntity<Object> getActivityStats() {
        if (!currentUserService.isAdmin()) {
            return org.springframework.http.ResponseEntity.status(403).body(Map.of("error", "Access denied"));
        }
        return org.springframework.http.ResponseEntity.ok(persistenceService.getActivityStats());
    }

    @GetMapping("/performance")
    public org.springframework.http.ResponseEntity<Object> getDriverPerformance() {
        if (!currentUserService.isAdmin()) {
            return org.springframework.http.ResponseEntity.status(403).body(Map.of("error", "Access denied"));
        }
        return org.springframework.http.ResponseEntity.ok(persistenceService.getDriverPerformance());
    }
}
