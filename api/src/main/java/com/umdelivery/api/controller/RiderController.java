package com.umdelivery.api.controller;

import com.umdelivery.api.entity.LocationEntity;
import com.umdelivery.api.entity.RiderEntity;
import com.umdelivery.api.repository.LocationRepository;
import com.umdelivery.api.repository.RiderRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.*;

/**
 * REST controller for rider management.
 */
@RestController
@RequestMapping("/riders")
public class RiderController {

    private final RiderRepository riderRepository;
    private final LocationRepository locationRepository;

    public RiderController(RiderRepository riderRepository, LocationRepository locationRepository) {
        this.riderRepository = riderRepository;
        this.locationRepository = locationRepository;
    }

    /**
     * GET /riders - Get all riders (optional ?status=available)
     */
    @GetMapping
    public ResponseEntity<Map<String, Object>> getAllRiders(
            @RequestParam(value = "status", required = false) String status) {

        List<RiderEntity> riders;
        if (status != null && !status.isEmpty()) {
            riders = riderRepository.findByStatus(status.toLowerCase());
        } else {
            riders = riderRepository.findAllWithLocation();
        }

        List<Map<String, Object>> riderList = new ArrayList<>();
        for (RiderEntity rider : riders) {
            riderList.add(riderToMap(rider));
        }

        return ResponseEntity.ok(Map.of(
                "riders", riderList,
                "count", riderList.size()));
    }

    /**
     * GET /riders/{id} - Get rider by ID
     */
    @GetMapping("/{id}")
    public ResponseEntity<Map<String, Object>> getRiderById(@PathVariable("id") UUID id) {
        RiderEntity rider = riderRepository.findById(id).orElse(null);
        if (rider == null) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(riderToMap(rider));
    }

    /**
     * POST /riders - Add a new rider
     */
    @PostMapping
    public ResponseEntity<Map<String, Object>> addRider(@RequestBody Map<String, String> request) {
        String riderCode = request.get("riderCode");
        String name = request.get("name");
        String locationCode = request.get("currentLocation");

        if (riderCode == null || name == null) {
            return ResponseEntity.badRequest().body(Map.of("error", "riderCode and name are required"));
        }

        if (riderRepository.existsByRiderCode(riderCode)) {
            return ResponseEntity.badRequest().body(Map.of("error", "Rider code already exists"));
        }

        RiderEntity rider = new RiderEntity();
        rider.setRiderCode(riderCode);
        rider.setName(name);
        rider.setStatus("available");

        if (locationCode != null) {
            LocationEntity location = locationRepository.findByCode(locationCode).orElse(null);
            rider.setCurrentLocation(location);
        }

        rider = riderRepository.save(rider);

        return ResponseEntity.ok(Map.of(
                "message", "Rider added successfully",
                "rider", riderToMap(rider)));
    }

    /**
     * PATCH /riders/{id} - Update rider status or location
     */
    @PatchMapping("/{id}")
    public ResponseEntity<Map<String, Object>> updateRider(
            @PathVariable("id") UUID id,
            @RequestBody Map<String, String> request) {

        RiderEntity rider = riderRepository.findById(id).orElse(null);
        if (rider == null) {
            return ResponseEntity.notFound().build();
        }

        String status = request.get("status");
        String locationCode = request.get("currentLocation");

        if (status != null) {
            String s = status.toLowerCase();
            boolean isValid = s.equals("available") || s.equals("delivering") || s.equals("offline");
            if (!isValid) {
                return ResponseEntity.badRequest().body(Map.of("error", "Invalid status"));
            }
            rider.setStatus(s);
        }

        if (locationCode != null) {
            LocationEntity location = locationRepository.findByCode(locationCode).orElse(null);
            if (location != null) {
                rider.setCurrentLocation(location);
            }
        }

        rider = riderRepository.save(rider);

        return ResponseEntity.ok(Map.of(
                "message", "Rider updated successfully",
                "rider", riderToMap(rider)));
    }

    private Map<String, Object> riderToMap(RiderEntity entity) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", entity.getId());
        map.put("riderCode", entity.getRiderCode());
        map.put("name", entity.getName());
        map.put("currentLocation", entity.getCurrentLocation() != null
                ? entity.getCurrentLocation().getCode()
                : null);
        map.put("status", entity.getStatus());
        map.put("createdAt", entity.getCreatedAt());
        return map;
    }
}
