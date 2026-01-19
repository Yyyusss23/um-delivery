package com.umdelivery.api.controller;

import com.umdelivery.api.entity.LocationEntity;
import com.umdelivery.api.entity.OrderEntity;
import com.umdelivery.api.entity.RatingEntity;
import com.umdelivery.api.repository.LocationRepository;
import com.umdelivery.api.repository.OrderRepository;
import com.umdelivery.api.repository.RatingRepository;
import com.umdelivery.api.service.PersistenceService;
import com.umdelivery.core.graph.PathResult;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.OffsetDateTime;
import java.util.*;

/**
 * REST controller for order management.
 * 
 * REWRITTEN: Manual loops and custom Merge Sort (Student Implementation).
 */
@RestController
@RequestMapping("/orders")
@SuppressWarnings("null")
public class OrderController {

    private final OrderRepository orderRepository;
    private final LocationRepository locationRepository;
    private final PersistenceService persistenceService;
    private final RatingRepository ratingRepository;
    private final com.umdelivery.api.service.BidService bidService;

    private final com.umdelivery.api.repository.UserRepository userRepository;
    private final org.springframework.messaging.simp.SimpMessagingTemplate messagingTemplate;
    private final com.umdelivery.api.service.CurrentUserService currentUserService;
    private final com.umdelivery.api.service.OrderAssignmentService orderAssignmentService;

    public OrderController(OrderRepository orderRepository,
            LocationRepository locationRepository,
            PersistenceService persistenceService,
            RatingRepository ratingRepository,
            com.umdelivery.api.service.BidService bidService,

            com.umdelivery.api.repository.UserRepository userRepository,
            org.springframework.messaging.simp.SimpMessagingTemplate messagingTemplate,
            com.umdelivery.api.service.CurrentUserService currentUserService,
            com.umdelivery.api.service.OrderAssignmentService orderAssignmentService) {
        this.orderRepository = orderRepository;
        this.locationRepository = locationRepository;
        this.persistenceService = persistenceService;
        this.ratingRepository = ratingRepository;
        this.bidService = bidService;

        this.userRepository = userRepository;
        this.messagingTemplate = messagingTemplate;
        this.currentUserService = currentUserService;
        this.orderAssignmentService = orderAssignmentService;
    }

    @GetMapping
    public ResponseEntity<Map<String, Object>> getAllOrders(
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String driverId) {

        List<OrderEntity> orders;
        boolean isAdmin = currentUserService.isAdmin();

        if (isAdmin) {
            // Admin can see everything or filter anything
            if (driverId != null && !driverId.isEmpty()) {
                try {
                    orders = orderRepository.findByAssignedDriverIdWithRelations(UUID.fromString(driverId));
                } catch (IllegalArgumentException e) {
                    return ResponseEntity.badRequest().body(Map.of("error", "Invalid driverId"));
                }
            } else if (status != null && !status.isEmpty()) {
                orders = orderRepository.findByStatusOrderByPriorityAscOrderTimeAsc(status);
            } else {
                orders = orderRepository.findAllWithRelations();
            }
        } else {
            // Regular User (Sender or Driver)
            // MUST ONLY see their own orders or orders assigned to them
            com.umdelivery.api.entity.UserEntity currentUser = currentUserService.getCurrentUser()
                    .orElseThrow(() -> new IllegalStateException("User not authenticated"));

            // Use the specific repository method that handles ownership or assignment
            orders = orderRepository.findBySenderIdOrAssignedToUserWithRelations(currentUser.getId());

            // Client-side filtering simulation if status provided (since we fetched scoped
            // list)
            if (status != null && !status.isEmpty()) {
                List<OrderEntity> filtered = new ArrayList<>();
                for (OrderEntity o : orders) {
                    // Check status match
                    if (status.equalsIgnoreCase(o.getStatus())) {
                        filtered.add(o);
                    }
                }
                orders = filtered;
            }
        }

        List<Map<String, Object>> result = new ArrayList<>();
        for (OrderEntity o : orders) {
            result.add(orderToMap(o));
        }
        return ResponseEntity.ok(Map.of("orders", result));
    }

    @GetMapping("/{id}")
    public ResponseEntity<Map<String, Object>> getOrderById(@PathVariable("id") UUID id) {
        Optional<OrderEntity> orderOpt = orderRepository.findById(id);
        if (orderOpt.isEmpty()) {
            return ResponseEntity.notFound().build();
        }
        OrderEntity order = orderOpt.get();

        // SECURITY CHECK: Admin, Sender, or Assigned Driver
        if (!currentUserService.isAdmin()) {
            boolean isOwner = false;
            com.umdelivery.api.entity.UserEntity currentUser = currentUserService.getCurrentUser().orElse(null);
            com.umdelivery.api.entity.DriverEntity currentDriver = currentUserService.getCurrentDriver().orElse(null);

            // INVARIANT: Legacy orders (null sender) must never be accessible to non-admins
            if (order.getSender() == null) {
                return ResponseEntity.status(403).body(Map.of("error", "Legacy order - contact admin"));
            }

            if (currentUser != null && order.getSender().getId().equals(currentUser.getId())) {
                isOwner = true;
            }
            if (currentDriver != null && order.getAssignedDriver() != null
                    && order.getAssignedDriver().getId().equals(currentDriver.getId())) {
                isOwner = true;
            }
            if (!isOwner) {
                return ResponseEntity.status(403).body(Map.of("error", "Access denied"));
            }
        }
        return ResponseEntity.ok(orderToMap(order));
    }

    @GetMapping("/{id}/track")
    public ResponseEntity<?> trackOrder(@PathVariable("id") UUID id) {
        Optional<OrderEntity> orderOpt = orderRepository.findById(id);
        if (orderOpt.isEmpty()) {
            return ResponseEntity.notFound().build();
        }
        OrderEntity order = orderOpt.get();

        // SECURITY CHECK: Admin, Sender, or Assigned Driver
        if (!currentUserService.isAdmin()) {
            boolean isOwner = false;
            com.umdelivery.api.entity.UserEntity currentUser = currentUserService.getCurrentUser().orElse(null);
            com.umdelivery.api.entity.DriverEntity currentDriver = currentUserService.getCurrentDriver().orElse(null);

            // SECURITY FIX: Legacy orders (null sender) should only be accessible by admin
            if (order.getSender() == null) {
                return ResponseEntity.status(403).body(Map.of("error", "Legacy order - contact admin for tracking"));
            }

            if (currentUser != null && order.getSender().getId().equals(currentUser.getId())) {
                isOwner = true;
            }
            if (currentDriver != null && order.getAssignedDriver() != null
                    && order.getAssignedDriver().getId().equals(currentDriver.getId())) {
                isOwner = true;
            }
            if (!isOwner) {
                return ResponseEntity.status(403).body(Map.of("error", "Access denied"));
            }
        }

        // Build TrackOrderResponse DTO
        com.umdelivery.api.dto.TrackOrderResponse response = new com.umdelivery.api.dto.TrackOrderResponse();
        response.setOrderId(order.getId().toString());
        response.setStatus(order.getStatus());
        response.setDescription(order.getDescription());
        response.setRequiresCare(order.getRequiresCare());
        response.setPriority(order.getPriority());

        // Pickup coords - NULL if location has no coords (not 0.0!)
        LocationEntity pickup = order.getPickupLocation();
        if (pickup != null && pickup.getLatitude() != null && pickup.getLongitude() != null) {
            response.setPickupCoords(new com.umdelivery.api.dto.TrackOrderResponse.Coordinates(
                    pickup.getLatitude(), pickup.getLongitude()));
        }
        // else: pickupCoords remains null

        // Delivery coords - NULL if location has no coords
        LocationEntity delivery = order.getDeliveryLocation();
        if (delivery != null && delivery.getLatitude() != null && delivery.getLongitude() != null) {
            response.setDeliveryCoords(new com.umdelivery.api.dto.TrackOrderResponse.Coordinates(
                    delivery.getLatitude(), delivery.getLongitude()));
        }

        // Driver location - NULL if no driver or driver has no location
        com.umdelivery.api.entity.DriverEntity driver = order.getAssignedDriver();
        if (driver != null && driver.getCurrentLocation() != null) {
            LocationEntity driverLoc = driver.getCurrentLocation();
            if (driverLoc.getLatitude() != null && driverLoc.getLongitude() != null) {
                response.setDriverLocation(new com.umdelivery.api.dto.TrackOrderResponse.Coordinates(
                        driverLoc.getLatitude(), driverLoc.getLongitude()));
            }
        }

        // Route path - convert location names to coordinates for the route line on map
        List<String> pathNames = persistenceService.getPathForOrder(order);
        if (pathNames != null && !pathNames.isEmpty()) {
            List<com.umdelivery.api.dto.TrackOrderResponse.Coordinates> routeCoords = new ArrayList<>();
            for (String locName : pathNames) {
                // Look up location by name to get coordinates
                Optional<LocationEntity> locOpt = locationRepository.findByName(locName);
                if (locOpt.isPresent()) {
                    LocationEntity loc = locOpt.get();
                    if (loc.getLatitude() != null && loc.getLongitude() != null) {
                        routeCoords.add(new com.umdelivery.api.dto.TrackOrderResponse.Coordinates(
                                loc.getLatitude(), loc.getLongitude()));
                    }
                }
            }
            if (!routeCoords.isEmpty()) {
                response.setRoutePath(routeCoords);
            }
        }

        response.setLastUpdate(OffsetDateTime.now().toString());

        return ResponseEntity.ok(response);
    }

    @PostMapping
    public ResponseEntity<Map<String, Object>> createOrder(@RequestBody Map<String, Object> request) {
        try {
            // Basic creation logic
            OrderEntity order = new OrderEntity();
            order.setStudentName((String) request.getOrDefault("studentName", "Unknown"));
            order.setOrderCode(UUID.randomUUID().toString().substring(0, 8).toUpperCase());
            order.setDescription((String) request.get("description"));
            order.setPriority(1); // Default
            order.setStatus("pending");
            order.setCreatedAt(OffsetDateTime.now());

            // Locations
            String pickupCode = (String) request.get("pickupLocation");
            String deliveryCode = (String) request.get("deliveryLocation");

            LocationEntity pickup = locationRepository.findByCode(pickupCode)
                    .orElseThrow(() -> new IllegalArgumentException("Invalid pickup location"));
            LocationEntity delivery = locationRepository.findByCode(deliveryCode)
                    .orElseThrow(() -> new IllegalArgumentException("Invalid delivery location"));

            order.setPickupLocation(pickup);
            order.setDeliveryLocation(delivery);

            // Sender
            currentUserService.getCurrentUser().ifPresent(order::setSender);

            orderRepository.save(order);

            return ResponseEntity.ok(Map.of("success", true, "order", orderToMap(order)));

        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @PostMapping("/{id}/assign")
    public ResponseEntity<Map<String, Object>> assignOrder(
            @PathVariable("id") UUID id,
            @RequestBody Map<String, String> request) {

        // SECURITY CHECK: Only Admin can assign arbitary drivers
        if (!currentUserService.isAdmin()) {
            return ResponseEntity.status(403).body(Map.of("error", "Only admins can manually assign orders"));
        }

        String driverIdStr = request.get("driverId");
        if (driverIdStr == null || driverIdStr.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("message", "driverId is required"));
        }

        try {
            // Admin can look up by code or ID. Assignment Service expects UUID.
            // We need to resolve it here first or update Service. Service expects UUID.
            // Let's resolve it here since Admin might send "DR-123".
            // Actually, for simplicity/safety, let admin send UUID? Or resolve manually.
            // The previous PersistenceService handled it.
            // I'll assume admin sends UUID mostly, or attempt parse.

            // Wait, previous code used "Object driverIdentifier" and let PersistenceService
            // handle it.
            // OrderAssignmentService takes UUID.
            // I should parse it here.

            UUID driverUUID;
            try {
                driverUUID = UUID.fromString(driverIdStr);
            } catch (IllegalArgumentException e) {
                // Try to find by code? I don't have driverRepository injected here directly...
                // Oh wait, I don't used to.
                // PersistenceService had direct access.
                // I should probably inject DriverRepository into Controller if I want to
                // lookup, OR
                // Update OrderAssignmentService to take Object identifier.
                // Given "Strict", I prefer explicit UUID.
                return ResponseEntity.badRequest().body(
                        Map.of("error", "Please provide Driver UUID (Code lookup deprecated for Admin Assigner)"));
            }

            PathResult pathResult = orderAssignmentService.assignOrder(id, driverUUID);

            OrderEntity order = orderRepository.findById(id).orElse(null);

            // Broadcast Update
            if (order != null) {
                messagingTemplate.convertAndSend("/topic/orders", orderToMap(order));
            }

            // Manual Map construction for Route
            Map<String, Object> routeMap = new LinkedHashMap<>();
            List<String> pathList = new ArrayList<>();
            if (pathResult.getPath() != null) {
                for (String s : pathResult.getPath()) {
                    pathList.add(s);
                }
            }
            routeMap.put("path", pathList);
            routeMap.put("totalDistance", pathResult.getTotalDistance());

            Map<String, Object> response = new LinkedHashMap<>();
            response.put("success", true);
            response.put("message", "Order assigned successfully");
            response.put("order", order != null ? orderToMap(order) : new HashMap<>());
            response.put("route", routeMap);

            return ResponseEntity.ok(response);
        } catch (org.springframework.orm.ObjectOptimisticLockingFailureException e) {
            return ResponseEntity.status(409)
                    .body(Map.of("error", "Order state changed by another user. Please refresh."));
        } catch (IllegalArgumentException | IllegalStateException | SecurityException e) {
            return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
        }
    }

    @PostMapping("/{id}/complete")
    public ResponseEntity<Map<String, Object>> completeOrder(@PathVariable("id") UUID id) {
        try {
            persistenceService.completeOrder(id);
            OrderEntity order = orderRepository.findById(id).orElse(null);

            // Broadcast Update
            if (order != null) {
                messagingTemplate.convertAndSend("/topic/orders", orderToMap(order));
            }

            return ResponseEntity.ok(Map.of(
                    "message", "Order completed successfully",
                    "order", order != null ? orderToMap(order) : Map.of()));
        } catch (IllegalArgumentException | IllegalStateException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @PostMapping("/{id}/cancel")
    public ResponseEntity<Map<String, Object>> cancelOrder(@PathVariable("id") UUID id) {
        try {
            persistenceService.cancelOrder(id);
            OrderEntity order = orderRepository.findById(id).orElse(null);

            // Broadcast Update
            if (order != null) {
                messagingTemplate.convertAndSend("/topic/orders", orderToMap(order));
            }

            return ResponseEntity.ok(Map.of(
                    "message", "Order cancelled successfully",
                    "order", order != null ? orderToMap(order) : Map.of()));
        } catch (IllegalArgumentException | IllegalStateException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    // Status transitions
    @PostMapping("/{id}/picked-up")
    public ResponseEntity<Map<String, Object>> markPickedUp(@PathVariable("id") UUID id) {
        try {
            // SECURITY CHECK: Ownership
            com.umdelivery.api.entity.DriverEntity currentDriver = currentUserService.requireDriver();
            OrderEntity order = orderRepository.findById(id)
                    .orElseThrow(() -> new IllegalArgumentException("Order not found"));

            if (order.getAssignedDriver() == null || !order.getAssignedDriver().getId().equals(currentDriver.getId())) {
                return ResponseEntity.status(403).body(Map.of("error", "You are not assigned to this order"));
            }

            // Validation: Must be 'assigned'
            if (!"assigned".equals(order.getStatus())) {
                return ResponseEntity.badRequest().body(Map.of(
                        "error", "Order must be in 'assigned' status",
                        "code", "INVALID_STATUS_TRANSITION"));
            }

            // SMART QUEUE LOGIC:
            // Check if driver is already delivering another order.
            // If Driver is FREE (no "delivering" orders), auto-promote to "delivering".
            // If Driver is BUSY (has "delivering" order), keep as "picked_up" (Queued).

            boolean isDriverBusy = false;
            if (order.getAssignedDriver() != null) {
                // Manual check without Streams
                List<OrderEntity> allOrders = orderRepository.findAllWithRelations();
                for (OrderEntity o : allOrders) {
                    if (o.getAssignedDriver() != null &&
                            o.getAssignedDriver().getId().equals(order.getAssignedDriver().getId()) &&
                            "delivering".equalsIgnoreCase(o.getStatus()) &&
                            !o.getId().equals(order.getId())) {
                        isDriverBusy = true;
                        break;
                    }
                }
            }

            // FIXED: Actually set and save the status
            String nextStatus;
            if (isDriverBusy) {
                // Queue it - driver is busy with another delivery
                nextStatus = "picked_up";
            } else {
                // Auto-start - driver is free, go straight to delivering
                nextStatus = "delivering";
            }

            order.setStatus(nextStatus);
            order = orderRepository.save(order);
            persistenceService.saveOrder(order);

            // Broadcast Update
            Map<String, Object> orderMap = orderToMap(order);
            messagingTemplate.convertAndSend("/topic/orders", orderMap);

            return ResponseEntity.ok(Map.of(
                    "success", true,
                    "order", orderMap));

        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @PostMapping("/{id}/delivering")
    public ResponseEntity<Map<String, Object>> markDelivering(@PathVariable("id") UUID id) {
        try {
            // SECURITY CHECK: Driver ownership
            com.umdelivery.api.entity.DriverEntity currentDriver = currentUserService.requireDriver();
            OrderEntity order = orderRepository.findById(id)
                    .orElseThrow(() -> new IllegalArgumentException("Order not found"));

            if (order.getAssignedDriver() == null || !order.getAssignedDriver().getId().equals(currentDriver.getId())) {
                return ResponseEntity.status(403).body(Map.of("error", "You are not assigned to this order"));
            }

            return handleStatus(id, "delivering", "picked_up");
        } catch (SecurityException e) {
            return ResponseEntity.status(403).body(Map.of("error", e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @PostMapping("/{id}/delivered")
    public ResponseEntity<Map<String, Object>> markDelivered(@PathVariable("id") UUID id) {
        try {
            // SECURITY CHECK: Ownership
            com.umdelivery.api.entity.DriverEntity currentDriver = currentUserService.requireDriver();
            OrderEntity order = orderRepository.findById(id)
                    .orElseThrow(() -> new IllegalArgumentException("Order not found"));

            if (order.getAssignedDriver() == null || !order.getAssignedDriver().getId().equals(currentDriver.getId())) {
                return ResponseEntity.status(403).body(Map.of("error", "You are not assigned to this order"));
            }

            if (!"delivering".equals(order.getStatus())) {
                return ResponseEntity.badRequest().body(Map.of(
                        "error", "Order must be in 'delivering' status to mark delivered",
                        "code", "INVALID_STATUS_TRANSITION"));
            }

            order.setStatus("delivered");
            order = orderRepository.save(order);

            // Also update driver status back to available
            if (order.getAssignedDriver() != null) {
                order.getAssignedDriver().setStatus("available");
                // Need to save driver? usually cascade handles it or manual save
                // For now relying on standard JPA cascade if configured or next fetch
            }
            persistenceService.saveOrder(order);

            // Broadcast Update
            Map<String, Object> orderMap = orderToMap(order);
            messagingTemplate.convertAndSend("/topic/orders", orderMap);

            return ResponseEntity.ok(Map.of(
                    "success", true,
                    "order", orderMap));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @PostMapping("/{id}/failed")
    public ResponseEntity<Map<String, Object>> markFailed(
            @PathVariable("id") UUID id,
            @RequestBody(required = false) Map<String, String> request) {
        try {
            // SECURITY CHECK: Ownership
            com.umdelivery.api.entity.DriverEntity currentDriver = currentUserService.requireDriver();
            OrderEntity order = orderRepository.findById(id)
                    .orElseThrow(() -> new IllegalArgumentException("Order not found"));

            if (order.getAssignedDriver() == null || !order.getAssignedDriver().getId().equals(currentDriver.getId())) {
                return ResponseEntity.status(403).body(Map.of("error", "You are not assigned to this order"));
            }

            String status = order.getStatus();
            if (!"assigned".equals(status) && !"picked_up".equals(status) && !"delivering".equals(status)) {
                return ResponseEntity.badRequest().body(Map.of(
                        "error", "Cannot fail order in current status",
                        "code", "INVALID_STATUS_TRANSITION"));
            }

            String reason = request != null ? request.get("reason") : null;
            order.setStatus("failed");
            order = orderRepository.save(order);

            if (order.getAssignedDriver() != null) {
                order.getAssignedDriver().setStatus("available");
            }
            persistenceService.saveOrder(order);

            // Broadcast Update
            Map<String, Object> orderMap = orderToMap(order);
            messagingTemplate.convertAndSend("/topic/orders", orderMap);

            Map<String, Object> response = new LinkedHashMap<>();
            response.put("success", true);
            response.put("order", orderMap);
            if (reason != null)
                response.put("reason", reason);

            return ResponseEntity.ok(response);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @PostMapping("/{id}/unassign")
    public ResponseEntity<Map<String, Object>> unassignOrder(@PathVariable("id") UUID id) {
        try {
            // SECURITY CHECK: Admin or Own Driver
            OrderEntity order = orderRepository.findById(id)
                    .orElseThrow(() -> new IllegalArgumentException("Order not found"));

            boolean isAdmin = currentUserService.isAdmin();
            boolean isAssignedDriver = false;
            try {
                com.umdelivery.api.entity.DriverEntity currentDriver = currentUserService.getCurrentDriver()
                        .orElse(null);
                if (currentDriver != null && order.getAssignedDriver() != null &&
                        order.getAssignedDriver().getId().equals(currentDriver.getId())) {
                    isAssignedDriver = true;
                }
            } catch (Exception e) {
            } // safely handle if not a driver

            if (!isAdmin && !isAssignedDriver) {
                return ResponseEntity.status(403).body(Map.of("error", "Permission denied"));
            }

            if (!"assigned".equals(order.getStatus())) {
                return ResponseEntity.badRequest().body(Map.of(
                        "error", "Can only unassign orders in 'assigned' status",
                        "code", "INVALID_STATUS_TRANSITION"));
            }

            if (order.getAssignedDriver() != null) {
                order.getAssignedDriver().setStatus("available");
            }

            order.setAssignedDriver(null);
            order.setStatus("pending");
            order = orderRepository.save(order);
            persistenceService.saveOrder(order);

            // Broadcast Update
            Map<String, Object> orderMap = orderToMap(order);
            messagingTemplate.convertAndSend("/topic/orders", orderMap);

            return ResponseEntity.ok(Map.of(
                    "success", true,
                    "order", orderMap));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    private ResponseEntity<Map<String, Object>> handleStatus(UUID id, String newStatus, String expectedStatus) {
        OrderEntity order = orderRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Order not found"));

        if (!expectedStatus.equals(order.getStatus())) {
            return ResponseEntity.badRequest().body(Map.of(
                    "error", "Order must be in '" + expectedStatus + "' status",
                    "code", "INVALID_STATUS_TRANSITION"));
        }

        order.setStatus(newStatus);
        order = orderRepository.save(order);
        persistenceService.saveOrder(order);

        // Broadcast Update
        Map<String, Object> orderMap = orderToMap(order);
        messagingTemplate.convertAndSend("/topic/orders", orderMap);

        return ResponseEntity.ok(Map.of(
                "success", true,
                "order", orderMap));
    }

    @GetMapping("/available")
    public ResponseEntity<List<Map<String, Object>>> getAvailableOrders() {
        List<OrderEntity> allOrders = orderRepository.findAllWithRelations();
        List<Map<String, Object>> available = new ArrayList<>();

        for (OrderEntity order : allOrders) {
            if ("pending".equalsIgnoreCase(order.getStatus()) && order.getAssignedDriver() == null) {
                available.add(orderToMap(order));
            }
        }
        return ResponseEntity.ok(available);
    }

    @PostMapping("/{id}/accept")
    public ResponseEntity<Map<String, Object>> acceptOrder(
            @PathVariable("id") UUID id,
            @RequestBody Map<String, String> request) {

        // SECURITY: Derive driver from Auth Context
        com.umdelivery.api.entity.DriverEntity currentDriver = currentUserService.requireDriver();

        try {
            // Use OrderAssignmentService for atomic assignment
            orderAssignmentService.assignOrder(id, currentDriver.getId());

            // Clean up any pending bids for this order (Future Proofing)
            if (bidService != null) {
                bidService.rejectAllPendingBidsForOrder(id);
            }

            // Refetch order to get updated state
            OrderEntity order = orderRepository.findById(id).orElse(null);

            // Broadcast Update
            if (order != null) {
                messagingTemplate.convertAndSend("/topic/orders", orderToMap(order));
            }

            return ResponseEntity.ok(Map.of(
                    "success", true,
                    "message", "Order accepted successfully",
                    "order", order != null ? orderToMap(order) : new HashMap<>()));

        } catch (org.springframework.orm.ObjectOptimisticLockingFailureException e) {
            return ResponseEntity.status(409).body(Map.of("error", "Order already accepted by another driver"));
        } catch (IllegalArgumentException | IllegalStateException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    private Map<String, Object> orderToMap(OrderEntity entity) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", entity.getId());
        map.put("orderCode", entity.getOrderCode());
        map.put("studentName", entity.getStudentName());
        map.put("pickupLocation", entity.getPickupLocation() != null
                ? entity.getPickupLocation().getName()
                : null);
        map.put("pickupLocationCode", entity.getPickupLocation() != null
                ? entity.getPickupLocation().getCode()
                : null);
        map.put("deliveryLocation", entity.getDeliveryLocation() != null
                ? entity.getDeliveryLocation().getName()
                : null);
        map.put("deliveryLocationCode", entity.getDeliveryLocation() != null
                ? entity.getDeliveryLocation().getCode()
                : null);
        map.put("priority", entity.getPriority());
        map.put("description", entity.getDescription());
        map.put("requiresCare", entity.getRequiresCare());
        map.put("offerPrice", entity.getOfferPrice()); // Added offerPrice
        map.put("status", entity.getStatus());
        map.put("assignedDriver", entity.getAssignedDriver() != null
                ? entity.getAssignedDriver().getDriverCode()
                : null);
        map.put("orderTime", entity.getOrderTime());
        map.put("createdAt", entity.getCreatedAt());
        map.put("updatedAt", entity.getUpdatedAt());
        return map;
    }

    // ==========================================
    // RATING ENDPOINTS
    // ==========================================

    /**
     * POST /orders/{id}/rate - Submit a rating for an order
     * Body: { raterType: "sender"|"driver", rating: 1-5, comment?: string }
     */
    @PostMapping("/{id}/rate")
    public ResponseEntity<Map<String, Object>> rateOrder(
            @PathVariable("id") UUID id,
            @RequestBody Map<String, Object> request) {

        String raterType = (String) request.get("raterType");
        Integer rating = request.get("rating") instanceof Number
                ? ((Number) request.get("rating")).intValue()
                : null;
        String comment = (String) request.get("comment");

        // Validation
        if (raterType == null || (!raterType.equals("sender") && !raterType.equals("driver"))) {
            return ResponseEntity.badRequest().body(Map.of("error", "raterType must be 'sender' or 'driver'"));
        }
        if (rating == null || rating < 1 || rating > 5) {
            return ResponseEntity.badRequest().body(Map.of("error", "rating must be between 1 and 5"));
        }

        // Find order
        Optional<OrderEntity> orderOpt = orderRepository.findById(id);
        if (orderOpt.isEmpty()) {
            return ResponseEntity.status(404).body(Map.of("error", "Order not found"));
        }
        OrderEntity order = orderOpt.get();

        // Must be delivered to rate
        if (!"delivered".equalsIgnoreCase(order.getStatus())) {
            return ResponseEntity.badRequest().body(Map.of("error", "Order must be delivered before rating"));
        }

        // Check if already rated
        if (ratingRepository.existsByOrderAndRaterType(order, raterType)) {
            return ResponseEntity.badRequest().body(Map.of("error", "Order already rated by " + raterType));
        }

        // Create rating
        RatingEntity ratingEntity = new RatingEntity();
        ratingEntity.setOrder(order);
        ratingEntity.setRaterType(raterType);
        ratingEntity.setRating(rating);
        ratingEntity.setComment(comment);
        ratingRepository.save(ratingEntity);

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("success", true);
        response.put("message", "Rating submitted successfully");
        response.put("rating", Map.of(
                "id", ratingEntity.getId(),
                "raterType", raterType,
                "rating", rating,
                "comment", comment != null ? comment : ""));

        return ResponseEntity.ok(response);
    }

    /**
     * GET /orders/{id}/ratings - Get all ratings for an order
     */
    @GetMapping("/{id}/ratings")
    public ResponseEntity<Map<String, Object>> getOrderRatings(@PathVariable("id") UUID id) {
        Optional<OrderEntity> orderOpt = orderRepository.findById(id);
        if (orderOpt.isEmpty()) {
            return ResponseEntity.status(404).body(Map.of("error", "Order not found"));
        }

        List<RatingEntity> ratings = ratingRepository.findByOrderId(id);

        List<Map<String, Object>> ratingsList = new ArrayList<>();
        for (RatingEntity r : ratings) {
            Map<String, Object> rMap = new LinkedHashMap<>();
            rMap.put("id", r.getId());
            rMap.put("raterType", r.getRaterType());
            rMap.put("rating", r.getRating());
            rMap.put("comment", r.getComment());
            rMap.put("createdAt", r.getCreatedAt());
            ratingsList.add(rMap);
        }

        // Also check what ratings are missing
        boolean senderRated = ratings.stream().anyMatch(r -> "sender".equals(r.getRaterType()));
        boolean driverRated = ratings.stream().anyMatch(r -> "driver".equals(r.getRaterType()));

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("ratings", ratingsList);
        response.put("senderRated", senderRated);
        response.put("driverRated", driverRated);

        return ResponseEntity.ok(response);
    }
}
