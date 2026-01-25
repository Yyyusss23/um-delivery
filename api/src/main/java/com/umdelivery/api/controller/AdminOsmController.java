package com.umdelivery.api.controller;

import com.umdelivery.api.service.OsmLocationService;
import com.umdelivery.api.service.OsmLocationService.SyncResult;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;

/**
 * Admin controller for OSM data sync.
 * Protected by admin secret header.
 */
@RestController
@RequestMapping("/admin/osm")
public class AdminOsmController {

    private final OsmLocationService osmLocationService;

    public AdminOsmController(OsmLocationService osmLocationService) {
        this.osmLocationService = osmLocationService;
    }

    /**
     * Trigger OSM location sync from Overpass API.
     * Requires X-Admin-Secret header for protection.
     */
    /**
     * Trigger OSM location sync from Overpass API.
     * Protected by Role-Based Access Control (ROLE_ADMIN).
     */
    @PostMapping("/sync")
    public ResponseEntity<Map<String, Object>> syncLocations(
            @RequestParam(defaultValue = "false") boolean reset) {

        SyncResult result = osmLocationService.syncFromOverpass(reset);

        Map<String, Object> response = new HashMap<>();
        response.put("success", result.isSuccess());
        response.put("inserted", result.inserted);
        response.put("updated", result.updated);
        response.put("skipped", result.skipped);
        response.put("total", result.getTotal());

        if (result.error != null) {
            response.put("error", result.error);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(response);
        }

        return ResponseEntity.ok(response);
    }
}
