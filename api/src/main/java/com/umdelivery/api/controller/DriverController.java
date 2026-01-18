package com.umdelivery.api.controller;

import com.umdelivery.api.entity.DriverEntity;
import com.umdelivery.api.repository.DriverRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.*;

/**
 * REST controller for driver management.
 */
@RestController
@RequestMapping("/drivers")
@SuppressWarnings("null")
public class DriverController {

    private final DriverRepository driverRepository;
    private final com.umdelivery.api.repository.OrderRepository orderRepository;
    private final com.fasterxml.jackson.databind.ObjectMapper objectMapper;
    private final com.umdelivery.api.service.CurrentUserService currentUserService;

    public DriverController(DriverRepository driverRepository,
            com.umdelivery.api.repository.OrderRepository orderRepository,
            com.fasterxml.jackson.databind.ObjectMapper objectMapper,
            com.umdelivery.api.service.CurrentUserService currentUserService) {
        this.driverRepository = driverRepository;
        this.orderRepository = orderRepository;
        this.objectMapper = objectMapper;
        this.currentUserService = currentUserService;
    }

    @GetMapping
    public ResponseEntity<Map<String, Object>> getAllDrivers() {
        if (!currentUserService.isAdmin()) {
            return ResponseEntity.status(403).body(Map.of("error", "Access denied: Admin only"));
        }

        Iterable<DriverEntity> drivers = driverRepository.findAll();
        List<Map<String, Object>> result = new ArrayList<>();
        for (DriverEntity d : drivers) {
            if ("deleted".equals(d.getAccountStatus())) {
                continue;
            }
            result.add(driverToMap(d));
        }
        return ResponseEntity.ok(Map.of("drivers", result, "count", result.size()));
    }

    @GetMapping("/{id}")
    public ResponseEntity<Map<String, Object>> getDriver(@PathVariable("id") UUID id) {
        // SECURITY CHECK: Admin or Self
        if (!currentUserService.isAdmin()) {
            com.umdelivery.api.entity.DriverEntity currentDriver = currentUserService.getCurrentDriver().orElse(null);
            if (currentDriver == null || !currentDriver.getId().equals(id)) {
                return ResponseEntity.status(403).body(Map.of("error", "Access denied"));
            }
        }
        return driverRepository.findById(id)
                .map(d -> ResponseEntity.ok(driverToMap(d)))
                .orElse(ResponseEntity.notFound().build());
    }

    /**
     * GET /drivers/{id}/orders - Get orders assigned to driver
     */
    @GetMapping("/{id}/orders")
    public ResponseEntity<Object> getDriverOrders(@PathVariable("id") UUID id) {
        // SECURITY CHECK: Admin or Self
        if (!currentUserService.isAdmin()) {
            com.umdelivery.api.entity.DriverEntity currentDriver = currentUserService.getCurrentDriver().orElse(null);
            if (currentDriver == null || !currentDriver.getId().equals(id)) {
                return ResponseEntity.status(403).body(Map.of("error", "Access denied"));
            }
        }

        DriverEntity driver = driverRepository.findById(id).orElse(null);
        if (driver == null)
            return ResponseEntity.notFound().build();

        List<com.umdelivery.api.entity.OrderEntity> orders = orderRepository.findByAssignedDriver(driver);
        List<Map<String, Object>> result = new ArrayList<>();
        for (com.umdelivery.api.entity.OrderEntity order : orders) {
            result.add(orderToMap(order));
        }
        return ResponseEntity.ok(result);
    }

    /**
     * POST /drivers/{id}/request-update - Driver requests profile update
     */
    @PostMapping("/{id}/request-update")
    public ResponseEntity<Map<String, Object>> requestUpdate(
            @PathVariable("id") UUID id,
            @RequestBody Map<String, Object> updates) {

        // SECURITY CHECK: Must be self
        com.umdelivery.api.entity.DriverEntity currentDriver = currentUserService.getCurrentDriver().orElse(null);
        if (currentDriver == null || !currentDriver.getId().equals(id)) {
            return ResponseEntity.status(403)
                    .body(Map.of("error", "Access denied: You can only request updates for your own profile"));
        }

        DriverEntity driver = driverRepository.findById(id).orElse(null);
        if (driver == null)
            return ResponseEntity.notFound().build();

        try {
            String json = objectMapper.writeValueAsString(updates);
            driver.setPendingUpdateJson(json);
            driverRepository.save(driver);
            return ResponseEntity.ok(Map.of("message", "Update request submitted", "driver", driverToMap(driver)));
        } catch (Exception e) {
            return ResponseEntity.internalServerError().body(Map.of("error", "Failed to process request"));
        }
    }

    /**
     * POST /drivers/{id}/resolve-update - Admin approves/rejects update
     */
    @PostMapping("/{id}/resolve-update")
    public ResponseEntity<Map<String, Object>> resolveUpdate(
            @PathVariable("id") UUID id,
            @RequestBody Map<String, String> body) {

        // SECURITY CHECK: Admin only
        if (!currentUserService.isAdmin()) {
            return ResponseEntity.status(403).body(Map.of("error", "Access denied: Admin only"));
        }

        DriverEntity driver = driverRepository.findById(id).orElse(null);
        if (driver == null)
            return ResponseEntity.notFound().build();

        String action = body.get("action");
        String pendingJson = driver.getPendingUpdateJson();

        if (pendingJson == null) {
            return ResponseEntity.badRequest().body(Map.of("error", "No pending update to resolve"));
        }

        if ("approve".equalsIgnoreCase(action)) {
            try {
                @SuppressWarnings("unchecked")
                Map<String, Object> updates = objectMapper.readValue(pendingJson, Map.class);

                if (updates.containsKey("name"))
                    driver.setName((String) updates.get("name"));
                if (updates.containsKey("email"))
                    driver.setEmail((String) updates.get("email"));
                if (updates.containsKey("phone"))
                    driver.setPhone((String) updates.get("phone"));
                if (updates.containsKey("plateNumber"))
                    driver.setPlateNumber((String) updates.get("plateNumber"));
                if (updates.containsKey("vehicleType"))
                    driver.setVehicleType((String) updates.get("vehicleType"));

                driver.setPendingUpdateJson(null);
                driverRepository.save(driver);
                return ResponseEntity.ok(Map.of("message", "Update approved", "driver", driverToMap(driver)));
            } catch (Exception e) {
                return ResponseEntity.internalServerError().body(Map.of("error", "Failed to apply updates"));
            }
        } else if ("reject".equalsIgnoreCase(action)) {
            driver.setPendingUpdateJson(null);
            driverRepository.save(driver);
            return ResponseEntity.ok(Map.of("message", "Update rejected", "driver", driverToMap(driver)));
        }

        return ResponseEntity.badRequest().body(Map.of("error", "Invalid action"));
    }

    /**
     * POST /drivers/register - New Driver Application
     */
    @PostMapping("/register")
    public ResponseEntity<Map<String, Object>> registerDriver(@RequestBody Map<String, String> request) {
        String name = request.get("name");
        String plateNumber = request.get("plateNumber");
        String email = request.get("email");
        String phone = request.get("phone");
        String password = request.get("password");
        String vehicleType = request.get("vehicleType");
        String maxCapStr = request.get("maxCapacity");

        if (name == null || plateNumber == null || password == null) {
            return ResponseEntity.badRequest().body(Map.of("error", "Name, Plate Number, and Password are required"));
        }

        DriverEntity driver = new DriverEntity();
        driver.setName(name);
        driver.setPlateNumber(plateNumber);
        driver.setEmail(email);
        driver.setPhone(phone);
        driver.setPassword(password);
        driver.setVehicleType(vehicleType != null ? vehicleType : "motorcycle");

        String vehiclePhotoUrl = request.get("vehiclePhoto");
        String hasCarrierBagStr = request.get("hasCarrierBag");

        try {
            if (maxCapStr != null) {
                driver.setMaxCapacity(Integer.parseInt(maxCapStr));
            }
        } catch (NumberFormatException e) {
            driver.setMaxCapacity(1);
        }

        driver.setVehiclePhotoUrl(vehiclePhotoUrl);
        driver.setHasCarrierBag(Boolean.parseBoolean(hasCarrierBagStr));

        // Auto-generate Driver Code
        long count = driverRepository.count();
        long nextId = count + 1;
        String code = "DR" + nextId;

        while (driverRepository.existsByDriverCode(code)) {
            nextId++;
            code = "DR" + nextId;
        }

        driver.setDriverCode(code);
        driver.setStatus("offline");
        driver.setAccountStatus("pending");

        DriverEntity saved = driverRepository.save(driver);

        return ResponseEntity.ok(Map.of(
                "message", "Application submitted successfully. Please wait for admin approval.",
                "driver", driverToMap(saved)));
    }

    @PostMapping("/{id}/approve")
    public ResponseEntity<Map<String, Object>> approveDriver(@PathVariable("id") UUID id) {
        // SECURITY CHECK: Admin only
        if (!currentUserService.isAdmin()) {
            return ResponseEntity.status(403).body(Map.of("error", "Access denied: Admin only"));
        }

        DriverEntity driver = driverRepository.findById(id).orElse(null);
        if (driver == null)
            return ResponseEntity.notFound().build();

        driver.setAccountStatus("active");
        driver = driverRepository.save(driver);

        return ResponseEntity.ok(Map.of("message", "Driver approved", "driver", driverToMap(driver)));
    }

    @PostMapping("/{id}/reject")
    public ResponseEntity<Map<String, Object>> rejectDriver(@PathVariable("id") UUID id) {
        // SECURITY CHECK: Admin only
        if (!currentUserService.isAdmin()) {
            return ResponseEntity.status(403).body(Map.of("error", "Access denied: Admin only"));
        }

        DriverEntity driver = driverRepository.findById(id).orElse(null);
        if (driver == null)
            return ResponseEntity.notFound().build();

        driver.setAccountStatus("rejected");
        driver = driverRepository.save(driver);
        return ResponseEntity.ok(Map.of("message", "Driver rejected", "driver", driverToMap(driver)));
    }

    @PostMapping("/{id}/ban")
    public ResponseEntity<Map<String, Object>> banDriver(@PathVariable("id") UUID id) {
        // SECURITY CHECK: Admin only
        if (!currentUserService.isAdmin()) {
            return ResponseEntity.status(403).body(Map.of("error", "Access denied: Admin only"));
        }

        DriverEntity driver = driverRepository.findById(id).orElse(null);
        if (driver == null)
            return ResponseEntity.notFound().build();

        driver.setAccountStatus("banned");
        driver = driverRepository.save(driver);
        return ResponseEntity.ok(Map.of("message", "Driver banned", "driver", driverToMap(driver)));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Object> deleteDriver(@PathVariable("id") UUID id) {
        // SECURITY CHECK: Admin only
        if (!currentUserService.isAdmin()) {
            return ResponseEntity.status(403).body(Map.of("error", "Access denied: Admin only"));
        }

        DriverEntity driver = driverRepository.findById(id).orElse(null);
        if (driver == null) {
            return ResponseEntity.notFound().build();
        }

        // Soft Delete
        driver.setAccountStatus("deleted");
        driver.setStatus("offline");
        driverRepository.save(driver);

        return ResponseEntity.noContent().build();
    }

    /**
     * PATCH /{id} - Update generic driver details (status, etc)
     */
    @PatchMapping("/{id}")
    public ResponseEntity<Map<String, Object>> updateDriver(
            @PathVariable("id") UUID id,
            @RequestBody Map<String, Object> updates) {

        // SECURITY CHECK: Admin or Self
        if (!currentUserService.isAdmin()) {
            com.umdelivery.api.entity.DriverEntity currentDriver = currentUserService.getCurrentDriver().orElse(null);
            if (currentDriver == null || !currentDriver.getId().equals(id)) {
                return ResponseEntity.status(403).body(Map.of("error", "Access denied"));
            }
        }

        DriverEntity driver = driverRepository.findById(id).orElse(null);
        if (driver == null)
            return ResponseEntity.notFound().build();

        if (updates.containsKey("status")) {
            driver.setStatus((String) updates.get("status"));
        }
        if (updates.containsKey("plateNumber")) {
            driver.setPlateNumber((String) updates.get("plateNumber"));
        }

        driver = driverRepository.save(driver);
        return ResponseEntity.ok(Map.of("message", "Driver updated", "driver", driverToMap(driver)));
    }

    // ==========================================
    // MAPPERS
    // ==========================================

    private Map<String, Object> driverToMap(DriverEntity entity) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", entity.getId());
        map.put("driverCode", entity.getDriverCode());
        map.put("name", entity.getName());
        map.put("plateNumber", entity.getPlateNumber());
        map.put("vehicleType", entity.getVehicleType());
        map.put("maxCapacity", entity.getMaxCapacity());
        map.put("vehiclePhoto", entity.getVehiclePhotoUrl());
        map.put("hasCarrierBag", entity.getHasCarrierBag());
        map.put("currentLoad", entity.getCurrentLoad());
        map.put("email", entity.getEmail());
        map.put("phone", entity.getPhone());
        map.put("currentLocation", entity.getCurrentLocation() != null
                ? entity.getCurrentLocation().getCode()
                : null);
        map.put("status", entity.getStatus());
        map.put("accountStatus", entity.getAccountStatus());
        map.put("createdAt", entity.getCreatedAt());

        if (entity.getPendingUpdateJson() != null) {
            try {
                map.put("pendingUpdate", objectMapper.readValue(entity.getPendingUpdateJson(), Map.class));
            } catch (Exception e) {
                map.put("pendingUpdate", "Error parsing update");
            }
        }

        return map;
    }

    private Map<String, Object> orderToMap(com.umdelivery.api.entity.OrderEntity entity) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", entity.getId());
        map.put("orderCode", entity.getOrderCode());
        map.put("studentName", entity.getStudentName());
        map.put("pickupLocation", entity.getPickupLocation() != null
                ? entity.getPickupLocation().getCode()
                : null);
        map.put("deliveryLocation", entity.getDeliveryLocation() != null
                ? entity.getDeliveryLocation().getCode()
                : null);
        map.put("priority", entity.getPriority());
        map.put("description", entity.getDescription());
        map.put("requiresCare", entity.getRequiresCare());
        map.put("status", entity.getStatus());
        map.put("orderTime", entity.getOrderTime());
        map.put("createdAt", entity.getCreatedAt());
        map.put("updatedAt", entity.getUpdatedAt());
        return map;
    }
}
