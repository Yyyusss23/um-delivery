package com.umdelivery.api.controller;

import com.umdelivery.api.entity.DriverEntity;
import com.umdelivery.api.repository.DriverRepository;
import com.umdelivery.api.service.RiderSearchService;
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
    private final com.umdelivery.api.security.policy.AuthorizationService authorizationService;
    private final RiderSearchService riderSearchService;
    private final com.umdelivery.api.service.DriverRoutePlannerService routePlannerService;

    public DriverController(DriverRepository driverRepository,
            com.umdelivery.api.repository.OrderRepository orderRepository,
            com.fasterxml.jackson.databind.ObjectMapper objectMapper,
            com.umdelivery.api.service.CurrentUserService currentUserService,
            com.umdelivery.api.security.policy.AuthorizationService authorizationService,
            RiderSearchService riderSearchService,
            com.umdelivery.api.service.DriverRoutePlannerService routePlannerService) {
        this.driverRepository = driverRepository;
        this.orderRepository = orderRepository;
        this.objectMapper = objectMapper;
        this.currentUserService = currentUserService;
        this.authorizationService = authorizationService;
        this.riderSearchService = riderSearchService;
        this.routePlannerService = routePlannerService;
    }

    /**
     * Get optimized route plan for driver.
     * Supports ?mode=fast (BFS) or default (Accurate/Dijkstra).
     */
    @GetMapping("/{id}/route-plan")
    public ResponseEntity<com.umdelivery.api.dto.RoutePlanDTO> getRoutePlan(
            @PathVariable("id") UUID id,
            @RequestParam(value = "mode", defaultValue = "accurate") String mode) {

        authorizationService.authorize(com.umdelivery.api.security.policy.Action.VIEW,
                com.umdelivery.api.security.policy.ResourceType.DRIVER, id);

        boolean fastMode = "fast".equalsIgnoreCase(mode);
        com.umdelivery.api.dto.RoutePlanDTO plan = routePlannerService.planRoute(id, fastMode);

        if (!plan.isFound()) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(plan);
    }

    @GetMapping
    public ResponseEntity<Map<String, Object>> getAllDrivers() {
        authorizationService.authorize(com.umdelivery.api.security.policy.Action.VIEW_LIST,
                com.umdelivery.api.security.policy.ResourceType.DRIVER);

        Iterable<DriverEntity> drivers = driverRepository.findAll();
        List<com.umdelivery.api.dto.DriverDTO> result = new ArrayList<>();
        int count = 0;
        for (DriverEntity d : drivers) {
            if ("deleted".equals(d.getAccountStatus())) {
                continue;
            }
            result.add(toDTO(d));
            count++;
        }
        return ResponseEntity.ok(Map.of("drivers", result, "count", count));
    }

    /**
     * Search for a driver by rider ID (R-XXXXX format).
     */
    @GetMapping("/search/rider-id/{riderId}")
    public ResponseEntity<com.umdelivery.api.dto.DriverDTO> getDriverByRiderId(
            @PathVariable("riderId") String riderId) {
        authorizationService.authorize(com.umdelivery.api.security.policy.Action.VIEW_LIST,
                com.umdelivery.api.security.policy.ResourceType.DRIVER);

        return riderSearchService.findByRiderId(riderId)
                .map(d -> ResponseEntity.ok(toDTO(d)))
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/{id}")
    public ResponseEntity<com.umdelivery.api.dto.DriverDTO> getDriver(@PathVariable("id") UUID id) {
        authorizationService.authorize(com.umdelivery.api.security.policy.Action.VIEW,
                com.umdelivery.api.security.policy.ResourceType.DRIVER, id);
        return driverRepository.findById(id)
                .map(d -> ResponseEntity.ok(toDTO(d)))
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/{id}/orders")
    public ResponseEntity<List<com.umdelivery.api.dto.OrderDTO>> getDriverOrders(@PathVariable("id") UUID id) {
        authorizationService.authorize(com.umdelivery.api.security.policy.Action.VIEW_ORDERS,
                com.umdelivery.api.security.policy.ResourceType.DRIVER, id);

        DriverEntity driver = driverRepository.findById(id).orElse(null);
        if (driver == null)
            return ResponseEntity.notFound().build();

        List<com.umdelivery.api.entity.OrderEntity> orders = orderRepository.findByAssignedDriver(driver);
        List<com.umdelivery.api.dto.OrderDTO> result = new ArrayList<>();
        for (com.umdelivery.api.entity.OrderEntity order : orders) {
            result.add(toOrderDTO(order));
        }
        return ResponseEntity.ok(result);
    }

    @PostMapping("/{id}/request-update")
    public ResponseEntity<Map<String, Object>> requestUpdate(
            @PathVariable("id") UUID id,
            @RequestBody Map<String, Object> updates) {

        authorizationService.authorize(com.umdelivery.api.security.policy.Action.UPDATE,
                com.umdelivery.api.security.policy.ResourceType.DRIVER, id);

        DriverEntity driver = driverRepository.findById(id).orElse(null);
        if (driver == null)
            return ResponseEntity.notFound().build();

        try {
            String json = objectMapper.writeValueAsString(updates);
            driver.setPendingUpdateJson(json);
            driverRepository.save(driver);
            return ResponseEntity.ok(Map.of("message", "Update request submitted", "driver", toDTO(driver)));
        } catch (Exception e) {
            return ResponseEntity.internalServerError().body(Map.of("error", "Failed to process request"));
        }
    }

    @PostMapping("/{id}/resolve-update")
    public ResponseEntity<Map<String, Object>> resolveUpdate(
            @PathVariable("id") UUID id,
            @RequestBody Map<String, String> body) {

        authorizationService.authorize(com.umdelivery.api.security.policy.Action.RESOLVE_UPDATE,
                com.umdelivery.api.security.policy.ResourceType.DRIVER, id);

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
                return ResponseEntity.ok(Map.of("message", "Update approved", "driver", toDTO(driver)));
            } catch (Exception e) {
                return ResponseEntity.internalServerError().body(Map.of("error", "Failed to apply updates"));
            }
        } else if ("reject".equalsIgnoreCase(action)) {
            driver.setPendingUpdateJson(null);
            driverRepository.save(driver);
            return ResponseEntity.ok(Map.of("message", "Update rejected", "driver", toDTO(driver)));
        }

        return ResponseEntity.badRequest().body(Map.of("error", "Invalid action"));
    }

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
                "driver", toDTO(saved)));
    }

    @PostMapping("/{id}/approve")
    public ResponseEntity<Map<String, Object>> approveDriver(@PathVariable("id") UUID id) {
        authorizationService.authorize(com.umdelivery.api.security.policy.Action.MANAGE,
                com.umdelivery.api.security.policy.ResourceType.DRIVER, id);

        DriverEntity driver = driverRepository.findById(id).orElse(null);
        if (driver == null)
            return ResponseEntity.notFound().build();

        driver.setAccountStatus("active");
        driver = driverRepository.save(driver);

        return ResponseEntity.ok(Map.of("message", "Driver approved", "driver", toDTO(driver)));
    }

    @PostMapping("/{id}/reject")
    public ResponseEntity<Map<String, Object>> rejectDriver(@PathVariable("id") UUID id) {
        authorizationService.authorize(com.umdelivery.api.security.policy.Action.MANAGE,
                com.umdelivery.api.security.policy.ResourceType.DRIVER, id);

        DriverEntity driver = driverRepository.findById(id).orElse(null);
        if (driver == null)
            return ResponseEntity.notFound().build();

        driver.setAccountStatus("rejected");
        driver = driverRepository.save(driver);
        return ResponseEntity.ok(Map.of("message", "Driver rejected", "driver", toDTO(driver)));
    }

    @PostMapping("/{id}/ban")
    public ResponseEntity<Map<String, Object>> banDriver(@PathVariable("id") UUID id) {
        authorizationService.authorize(com.umdelivery.api.security.policy.Action.MANAGE,
                com.umdelivery.api.security.policy.ResourceType.DRIVER, id);

        DriverEntity driver = driverRepository.findById(id).orElse(null);
        if (driver == null)
            return ResponseEntity.notFound().build();

        driver.setAccountStatus("banned");
        driver = driverRepository.save(driver);
        return ResponseEntity.ok(Map.of("message", "Driver banned", "driver", toDTO(driver)));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Object> deleteDriver(@PathVariable("id") UUID id) {
        authorizationService.authorize(com.umdelivery.api.security.policy.Action.DELETE,
                com.umdelivery.api.security.policy.ResourceType.DRIVER, id);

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

    @PatchMapping("/{id}")
    public ResponseEntity<Map<String, Object>> updateDriver(
            @PathVariable("id") UUID id,
            @RequestBody Map<String, Object> updates) {

        authorizationService.authorize(com.umdelivery.api.security.policy.Action.UPDATE,
                com.umdelivery.api.security.policy.ResourceType.DRIVER, id);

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
        return ResponseEntity.ok(Map.of("message", "Driver updated", "driver", toDTO(driver)));
    }

    private com.umdelivery.api.dto.DriverDTO toDTO(DriverEntity entity) {
        com.umdelivery.api.dto.DriverDTO dto = new com.umdelivery.api.dto.DriverDTO();
        dto.setId(entity.getId());
        dto.setDriverCode(entity.getDriverCode());
        dto.setName(entity.getName());
        dto.setPlateNumber(entity.getPlateNumber());
        dto.setVehicleType(entity.getVehicleType());
        dto.setStatus(entity.getStatus());
        dto.setMaxCapacity(entity.getMaxCapacity());
        dto.setVehiclePhoto(entity.getVehiclePhotoUrl());
        dto.setHasCarrierBag(entity.getHasCarrierBag());
        dto.setCurrentLoad(entity.getCurrentLoad());

        // Handling lazy loading of Current Location safely
        // If loaded, map it. If not, ignore or rely on OSIV if acceptable.
        // Checking "entity.getCurrentLocation() != null" triggers load if proxy.
        if (entity.getCurrentLocation() != null) {
            com.umdelivery.api.dto.LocationDTO loc = new com.umdelivery.api.dto.LocationDTO();
            loc.setId(entity.getCurrentLocation().getId());
            loc.setCode(entity.getCurrentLocation().getCode());
            loc.setName(entity.getCurrentLocation().getName());
            loc.setLatitude(entity.getCurrentLocation().getLatitude());
            loc.setLongitude(entity.getCurrentLocation().getLongitude());
            dto.setCurrentLocation(loc);
        }

        dto.setEmail(entity.getEmail());
        dto.setPhone(entity.getPhone());
        return dto;
    }

    private com.umdelivery.api.dto.OrderDTO toOrderDTO(com.umdelivery.api.entity.OrderEntity entity) {
        // Limited mapping for driver orders view
        com.umdelivery.api.dto.OrderDTO dto = new com.umdelivery.api.dto.OrderDTO();
        dto.setId(entity.getId());
        dto.setOrderCode(entity.getOrderCode());
        dto.setStudentName(entity.getStudentName());
        dto.setPriority(entity.getPriority());
        dto.setDescription(entity.getDescription());
        dto.setStatus(entity.getStatus());
        dto.setOrderTime(entity.getOrderTime());

        if (entity.getPickupLocation() != null) {
            com.umdelivery.api.dto.LocationDTO loc = new com.umdelivery.api.dto.LocationDTO();
            loc.setId(entity.getPickupLocation().getId());
            loc.setName(entity.getPickupLocation().getName());
            loc.setCode(entity.getPickupLocation().getCode());
            dto.setPickupLocation(loc);
        }
        if (entity.getDeliveryLocation() != null) {
            com.umdelivery.api.dto.LocationDTO loc = new com.umdelivery.api.dto.LocationDTO();
            loc.setId(entity.getDeliveryLocation().getId());
            loc.setName(entity.getDeliveryLocation().getName());
            loc.setCode(entity.getDeliveryLocation().getCode());
            dto.setDeliveryLocation(loc);
        }
        return dto;
    }
}
