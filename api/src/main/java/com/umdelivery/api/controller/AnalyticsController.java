package com.umdelivery.api.controller;

import com.umdelivery.api.service.AnalyticsService;
import com.umdelivery.api.service.CurrentUserService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

/**
 * Module 5 analytics for admins.
 *
 * GET /analytics/flagged-drivers?days=30            UC5.4
 * GET /analytics/demand-forecast?days=7&limit=24    UC5.5
 */
@RestController
@RequestMapping("/analytics")
public class AnalyticsController {

    private final AnalyticsService analyticsService;
    private final CurrentUserService currentUserService;

    public AnalyticsController(AnalyticsService analyticsService, CurrentUserService currentUserService) {
        this.analyticsService = analyticsService;
        this.currentUserService = currentUserService;
    }

    @GetMapping("/flagged-drivers")
    public ResponseEntity<?> flaggedDrivers(@RequestParam(name = "days", defaultValue = "30") int days) {
        if (!currentUserService.isAdmin()) {
            return ResponseEntity.status(403).body(Map.of("error", "Access denied"));
        }
        if (days < 1 || days > 90) {
            return ResponseEntity.badRequest().body(Map.of("error", "days must be between 1 and 90"));
        }
        return ResponseEntity.ok(analyticsService.flaggedDrivers(days));
    }

    @GetMapping("/demand-forecast")
    public ResponseEntity<?> demandForecast(@RequestParam(name = "days", defaultValue = "7") int days,
            @RequestParam(name = "limit", defaultValue = "24") int limit) {
        if (!currentUserService.isAdmin()) {
            return ResponseEntity.status(403).body(Map.of("error", "Access denied"));
        }
        if (days < 1 || days > 90) {
            return ResponseEntity.badRequest().body(Map.of("error", "days must be between 1 and 90"));
        }
        if (limit < 1 || limit > 500) {
            return ResponseEntity.badRequest().body(Map.of("error", "limit must be between 1 and 500"));
        }
        return ResponseEntity.ok(analyticsService.demandForecast(days, limit));
    }
}
