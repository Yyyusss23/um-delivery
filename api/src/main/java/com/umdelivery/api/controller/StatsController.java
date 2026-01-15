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

    @Autowired
    public StatsController(PersistenceService persistenceService) {
        this.persistenceService = persistenceService;
    }

    /**
     * Root endpoint for general dashboard summary.
     * Keeps backward compatibility with existing frontend.
     */
    @GetMapping
    public Map<String, Object> getStats() {
        return persistenceService.getSummaryStats();
    }

    @GetMapping("/revenue")
    public List<Map<String, Object>> getRevenueStats() {
        return persistenceService.getRevenueStats();
    }

    @GetMapping("/activity")
    public List<Map<String, Object>> getActivityStats() {
        return persistenceService.getActivityStats();
    }

    @GetMapping("/performance")
    public List<Map<String, Object>> getDriverPerformance() {
        return persistenceService.getDriverPerformance();
    }
}
