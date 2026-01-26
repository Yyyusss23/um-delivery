package com.umdelivery.api.controller;

import com.umdelivery.api.entity.LocationEntity;
import com.umdelivery.api.entity.OrderEntity;
import com.umdelivery.api.repository.LocationRepository;
import com.umdelivery.api.repository.OrderRepository;
import com.umdelivery.api.service.PersistenceService;
import com.umdelivery.core.graph.PathResult;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.OffsetDateTime;
import java.util.*;

import com.umdelivery.api.security.policy.AuthorizationService;
import com.umdelivery.api.security.policy.Action;
import com.umdelivery.api.security.policy.ResourceType;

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
    private final com.umdelivery.api.repository.UserRepository userRepository;
    private final org.springframework.messaging.simp.SimpMessagingTemplate messagingTemplate;
    private final com.umdelivery.api.service.CurrentUserService currentUserService;
    private final com.umdelivery.api.service.OrderAssignmentService orderAssignmentService;
    private final AuthorizationService authorizationService;

    public OrderController(OrderRepository orderRepository,
            LocationRepository locationRepository,
            PersistenceService persistenceService,
            com.umdelivery.api.repository.UserRepository userRepository,
            org.springframework.messaging.simp.SimpMessagingTemplate messagingTemplate,
            com.umdelivery.api.service.CurrentUserService currentUserService,
            com.umdelivery.api.service.OrderAssignmentService orderAssignmentService,
            AuthorizationService authorizationService) {
        this.orderRepository = orderRepository;
        this.locationRepository = locationRepository;
        this.persistenceService = persistenceService;
        this.userRepository = userRepository;
        this.messagingTemplate = messagingTemplate;
        this.currentUserService = currentUserService;
        this.orderAssignmentService = orderAssignmentService;
        this.authorizationService = authorizationService;
    }

    /**
     * GET /orders - Retrieve orders with pagination support.
     * 
     * <h3>Pagination Parameters:</h3>
     * <ul>
     * <li><b>page</b> (optional, default=0): Zero-based page index</li>
     * <li><b>pageSize</b> (optional, default=10, max=100): Number of items per
     * page</li>
     * </ul>
     * 
     * <h3>Filter Parameters:</h3>
     * <ul>
     * <li><b>status</b> (optional): Filter by order status (pending, assigned,
     * in_transit, delivered)</li>
     * <li><b>driverId</b> (optional, admin only): Filter by assigned driver
     * UUID</li>
     * </ul>
     * 
     * <h3>Response Format:</h3>
     * 
     * <pre>
     * {
     *   "orders": [...],      // Array of order objects
     *   "total": 150,         // Total matching orders
     *   "page": 0,            // Current page (0-indexed)
     *   "pageSize": 10,       // Items per page
     *   "totalPages": 15      // Total pages available
     * }
     * </pre>
     * 
     * <h3>Authorization:</h3>
     * <ul>
     * <li>Admin: Can see all orders</li>
     * <li>Sender: Can only see orders they created</li>
     * <li>Driver: Can only see orders assigned to them</li>
     * </ul>
     *
     * @param status   Filter by status (optional)
     * @param driverId Filter by driver UUID (admin only)
     * @param page     Page number (0-indexed, default 0)
     * @param pageSize Items per page (default 10, max 100)
     * @return Paginated list of orders with metadata
     */
    @GetMapping
    public ResponseEntity<Map<String, Object>> getAllOrders(
            @RequestParam(name = "status", required = false) String status,
            @RequestParam(name = "driverId", required = false) String driverId,
            @RequestParam(name = "driverCode", required = false) String driverCode,
            @RequestParam(name = "page", required = false, defaultValue = "0") int page,
            @RequestParam(name = "pageSize", required = false, defaultValue = "10") int pageSize) {

        authorizationService.authorize(Action.VIEW_LIST, ResourceType.ORDER);

        // Validate pagination params
        if (page < 0)
            page = 0;
        if (pageSize < 1)
            pageSize = 10;
        if (pageSize > 100)
            pageSize = 100;

        List<OrderEntity> orders;
        long total;
        boolean isAdmin = currentUserService.isAdmin();
        org.springframework.data.domain.Pageable pageable = org.springframework.data.domain.PageRequest.of(page,
                pageSize);

        if (isAdmin) {
            // Admin can see everything or filter
            if (driverId != null && !driverId.isEmpty()) {
                try {
                    orders = orderRepository.findByAssignedDriverIdWithRelations(UUID.fromString(driverId));
                    total = orders.size();
                } catch (IllegalArgumentException e) {
                    return ResponseEntity.badRequest().body(Map.of("error", "Invalid driverId"));
                }
            } else if (driverCode != null && !driverCode.isEmpty()) {
                orders = orderRepository.findByDriverCodeWithRelationsAdminOnly(driverCode);
                total = orders.size();
            } else {
                orders = orderRepository.findAllPaginated(status, pageable);
                total = orderRepository.countByStatusFilter(status);
            }
        } else {
            com.umdelivery.api.entity.UserEntity currentUser = currentUserService.getCurrentUser()
                    .orElseThrow(() -> new IllegalStateException("User not authenticated"));

            orders = orderRepository.findByUserPaginated(currentUser.getId(), status, pageable);
            total = orderRepository.countByUserAndStatus(currentUser.getId(), status);
        }

        List<com.umdelivery.api.dto.OrderDTO> result = new ArrayList<>();
        for (OrderEntity o : orders) {
            result.add(toDTO(o));
        }

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("orders", result);
        response.put("total", total);
        response.put("page", page);
        response.put("pageSize", pageSize);
        response.put("totalPages", (int) Math.ceil((double) total / pageSize));

        return ResponseEntity.ok(response);
    }

    @GetMapping("/{id}")
    public ResponseEntity<com.umdelivery.api.dto.OrderDTO> getOrderById(@PathVariable("id") UUID id) {
        Optional<OrderEntity> orderOpt = orderRepository.findById(id);
        if (orderOpt.isEmpty()) {
            return ResponseEntity.notFound().build();
        }
        OrderEntity order = orderOpt.get();

        authorizationService.authorize(Action.VIEW, order);
        return ResponseEntity.ok(toDTO(order));
    }

    // ... (keep trackOrder as is, it returns its own TrackOrderResponse DTO
    // already) ...

    @GetMapping("/{id}/track")
    public ResponseEntity<?> trackOrder(@PathVariable("id") UUID id) {
        // Keeping existing logic as it uses specific DTO
        return trackOrderInternal(id);
    }

    private ResponseEntity<?> trackOrderInternal(UUID id) {
        Optional<OrderEntity> orderOpt = orderRepository.findById(id);
        if (orderOpt.isEmpty()) {
            return ResponseEntity.notFound().build();
        }
        OrderEntity order = orderOpt.get();

        authorizationService.authorize(Action.TRACK, order);

        com.umdelivery.api.dto.TrackOrderResponse response = new com.umdelivery.api.dto.TrackOrderResponse();
        response.setOrderId(order.getId().toString());
        response.setStatus(order.getStatus());
        response.setDescription(order.getDescription());
        response.setRequiresCare(order.getRequiresCare());
        response.setPriority(order.getPriority());

        if (order.getPickupLocation() != null) {
            response.setPickupCoords(new com.umdelivery.api.dto.TrackOrderResponse.Coordinates(
                    order.getPickupLocation().getLatitude(), order.getPickupLocation().getLongitude()));
        }
        if (order.getDeliveryLocation() != null) {
            response.setDeliveryCoords(new com.umdelivery.api.dto.TrackOrderResponse.Coordinates(
                    order.getDeliveryLocation().getLatitude(), order.getDeliveryLocation().getLongitude()));
        }
        if (order.getAssignedDriver() != null && order.getAssignedDriver().getCurrentLocation() != null) {
            response.setDriverLocation(new com.umdelivery.api.dto.TrackOrderResponse.Coordinates(
                    order.getAssignedDriver().getCurrentLocation().getLatitude(),
                    order.getAssignedDriver().getCurrentLocation().getLongitude()));
        }

        List<String> pathNames = persistenceService.getPathForOrder(order);
        if (pathNames != null && !pathNames.isEmpty()) {
            List<com.umdelivery.api.dto.TrackOrderResponse.Coordinates> routeCoords = new ArrayList<>();
            for (String locName : pathNames) {
                locationRepository.findByName(locName).ifPresent(loc -> {
                    routeCoords.add(new com.umdelivery.api.dto.TrackOrderResponse.Coordinates(loc.getLatitude(),
                            loc.getLongitude()));
                });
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
            authorizationService.authorize(Action.CREATE, ResourceType.ORDER);

            OrderEntity order = new OrderEntity();
            order.setStudentName((String) request.getOrDefault("studentName", "Unknown"));
            order.setOrderCode(UUID.randomUUID().toString().substring(0, 8).toUpperCase());
            order.setDescription((String) request.get("description"));
            order.setPriority(1);
            order.setStatus("pending");
            order.setCreatedAt(OffsetDateTime.now());

            String pickupCode = (String) request.get("pickupLocation");
            String deliveryCode = (String) request.get("deliveryLocation");

            LocationEntity pickup = locationRepository.findByCode(pickupCode)
                    .orElseThrow(() -> new IllegalArgumentException("Invalid pickup location"));
            LocationEntity delivery = locationRepository.findByCode(deliveryCode)
                    .orElseThrow(() -> new IllegalArgumentException("Invalid delivery location"));

            order.setPickupLocation(pickup);
            order.setDeliveryLocation(delivery);
            currentUserService.getCurrentUser().ifPresent(order::setSender);

            orderRepository.save(order);

            return ResponseEntity.ok(Map.of("success", true, "order", toDTO(order)));

        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @PostMapping("/{id}/assign")
    public ResponseEntity<Map<String, Object>> assignOrder(
            @PathVariable("id") UUID id,
            @RequestBody Map<String, String> request) {

        authorizationService.authorize(Action.ASSIGN, ResourceType.ORDER, id);

        String driverIdStr = request.get("driverId");
        if (driverIdStr == null || driverIdStr.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("message", "driverId is required"));
        }

        try {
            UUID driverUUID;
            try {
                driverUUID = UUID.fromString(driverIdStr);
            } catch (IllegalArgumentException e) {
                return ResponseEntity.badRequest().body(
                        Map.of("error", "Please provide Driver UUID"));
            }

            PathResult pathResult = orderAssignmentService.assignOrder(id, driverUUID);
            OrderEntity order = orderRepository.findById(id).orElse(null);

            // Broadcast DTO instead of map
            if (order != null) {
                // messagingTemplate.convertAndSend("/topic/orders", toDTO(order)); // Message
                // type change risk
                // Keeping Map for websockets to be safe or updating?
                // Let's use DTO for consistency but Jackson handles it.
                messagingTemplate.convertAndSend("/topic/orders", toDTO(order));
            }

            Map<String, Object> routeMap = new LinkedHashMap<>();
            List<String> pathList = new ArrayList<>();
            if (pathResult.getPath() != null) {
                // MyLinkedList might not implement Collection, use loop
                com.umdelivery.core.ds.MyIterator<String> pathIt = pathResult.getPath().iterator();
                while (pathIt.hasNext()) {
                    pathList.add(pathIt.next());
                }
            }
            routeMap.put("path", pathList);
            routeMap.put("totalDistance", pathResult.getTotalDistance());

            Map<String, Object> response = new LinkedHashMap<>();
            response.put("success", true);
            response.put("message", "Order assigned successfully");
            response.put("order", order != null ? toDTO(order) : null);
            response.put("route", routeMap);

            return ResponseEntity.ok(response);
        } catch (org.springframework.orm.ObjectOptimisticLockingFailureException e) {
            return ResponseEntity.status(409).body(Map.of("error", "Order state changed by another user"));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
        }
    }

    @PostMapping("/{id}/complete")
    public ResponseEntity<Map<String, Object>> completeOrder(@PathVariable("id") UUID id) {
        return handleSimpleAction(id, Action.COMPLETE, () -> persistenceService.completeOrder(id),
                "Order completed successfully");
    }

    @PostMapping("/{id}/cancel")
    public ResponseEntity<Map<String, Object>> cancelOrder(@PathVariable("id") UUID id) {
        return handleSimpleAction(id, Action.CANCEL, () -> persistenceService.cancelOrder(id),
                "Order cancelled successfully");
    }

    @PostMapping("/{id}/picked-up")
    public ResponseEntity<Map<String, Object>> markPickedUp(@PathVariable("id") UUID id) {
        try {
            com.umdelivery.api.entity.DriverEntity currentDriver = currentUserService.requireDriver();
            OrderEntity order = orderRepository.findById(id)
                    .orElseThrow(() -> new IllegalArgumentException("Order not found"));

            if (order.getAssignedDriver() == null || !order.getAssignedDriver().getId().equals(currentDriver.getId())) {
                return ResponseEntity.status(403).body(Map.of("error", "You are not assigned to this order"));
            }

            if (!"assigned".equals(order.getStatus())) {
                return ResponseEntity.badRequest().body(Map.of("error", "Order must be in 'assigned' status"));
            }

            boolean isDriverBusy = false;
            if (order.getAssignedDriver() != null) {
                long deliveringCount = orderRepository.countByAssignedDriverAndStatus(order.getAssignedDriver(),
                        "delivering");
                if (deliveringCount > 0) {
                    isDriverBusy = true;
                }
            }

            String nextStatus = isDriverBusy ? "picked_up" : "delivering";
            order.setStatus(nextStatus);
            order = orderRepository.save(order);
            persistenceService.saveOrder(order);

            messagingTemplate.convertAndSend("/topic/orders", toDTO(order));

            return ResponseEntity.ok(Map.of("success", true, "order", toDTO(order)));

        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @PostMapping("/{id}/delivering")
    public ResponseEntity<Map<String, Object>> markDelivering(@PathVariable("id") UUID id) {
        try {
            OrderEntity order = orderRepository.findById(id)
                    .orElseThrow(() -> new IllegalArgumentException("Order not found"));
            authorizationService.authorize(Action.UPDATE_STATUS, order);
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
            OrderEntity order = orderRepository.findById(id)
                    .orElseThrow(() -> new IllegalArgumentException("Order not found"));
            authorizationService.authorize(Action.UPDATE_STATUS, order);

            if (!"delivering".equals(order.getStatus())) {
                return ResponseEntity.badRequest().body(Map.of("error", "Order must be in 'delivering' status"));
            }

            order.setStatus("delivered");
            order = orderRepository.save(order);
            if (order.getAssignedDriver() != null) {
                order.getAssignedDriver().setStatus("available");
            }
            persistenceService.saveOrder(order);

            messagingTemplate.convertAndSend("/topic/orders", toDTO(order));
            return ResponseEntity.ok(Map.of("success", true, "order", toDTO(order)));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @PostMapping("/{id}/failed")
    public ResponseEntity<Map<String, Object>> markFailed(@PathVariable("id") UUID id,
            @RequestBody(required = false) Map<String, String> request) {
        try {
            OrderEntity order = orderRepository.findById(id)
                    .orElseThrow(() -> new IllegalArgumentException("Order not found"));
            authorizationService.authorize(Action.UPDATE_STATUS, order);

            String status = order.getStatus();
            if (!"assigned".equals(status) && !"picked_up".equals(status) && !"delivering".equals(status)) {
                return ResponseEntity.badRequest().body(Map.of("error", "Cannot fail order in current status"));
            }

            order.setStatus("failed");
            order = orderRepository.save(order);
            if (order.getAssignedDriver() != null) {
                order.getAssignedDriver().setStatus("available");
            }
            persistenceService.saveOrder(order);

            messagingTemplate.convertAndSend("/topic/orders", toDTO(order));
            return ResponseEntity.ok(Map.of("success", true, "order", toDTO(order), "reason",
                    request != null ? request.get("reason") : ""));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @PostMapping("/{id}/unassign")
    public ResponseEntity<Map<String, Object>> unassignOrder(@PathVariable("id") UUID id) {
        return handleSimpleAction(id, Action.UNASSIGN, () -> {
            OrderEntity order = orderRepository.findById(id).orElseThrow();
            if (!"assigned".equals(order.getStatus()))
                throw new IllegalArgumentException("Must be assigned");
            order.setAssignedDriver(null);
            order.setStatus("pending");
            orderRepository.save(order);
            persistenceService.saveOrder(order);
        }, "Order unassigned");
    }

    // Helper for simple actions (complete, cancel, unassign)
    private ResponseEntity<Map<String, Object>> handleSimpleAction(UUID id, Action action, Runnable actionLogic,
            String successMsg) {
        try {
            authorizationService.authorize(action, ResourceType.ORDER, id);
            actionLogic.run();
            OrderEntity order = orderRepository.findById(id).orElse(null);
            if (order != null)
                messagingTemplate.convertAndSend("/topic/orders", toDTO(order));
            return ResponseEntity.ok(Map.of("message", successMsg, "order", order != null ? toDTO(order) : null));
        } catch (org.springframework.security.access.AccessDeniedException e) {
            throw e; // Let global handler return 403
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    private ResponseEntity<Map<String, Object>> handleStatus(UUID id, String newStatus, String expectedStatus) {
        OrderEntity order = orderRepository.findById(id).orElseThrow();
        if (!expectedStatus.equals(order.getStatus())) {
            return ResponseEntity.badRequest()
                    .body(Map.of("error", "Order must be in '" + expectedStatus + "' status"));
        }
        order.setStatus(newStatus);
        order = orderRepository.save(order);
        persistenceService.saveOrder(order);
        messagingTemplate.convertAndSend("/topic/orders", toDTO(order));
        return ResponseEntity.ok(Map.of("success", true, "order", toDTO(order)));
    }

    private com.umdelivery.api.dto.OrderDTO toDTO(OrderEntity entity) {
        com.umdelivery.api.dto.OrderDTO dto = new com.umdelivery.api.dto.OrderDTO();
        dto.setId(entity.getId());
        dto.setOrderCode(entity.getOrderCode());
        dto.setStudentName(entity.getStudentName());
        dto.setPriority(entity.getPriority());
        dto.setDescription(entity.getDescription());
        dto.setRequiresCare(entity.getRequiresCare());
        dto.setOfferPrice(entity.getOfferPrice());
        dto.setStatus(entity.getStatus());
        dto.setOrderTime(entity.getOrderTime());
        dto.setCreatedAt(entity.getCreatedAt());
        dto.setUpdatedAt(entity.getUpdatedAt());

        if (entity.getPickupLocation() != null) {
            com.umdelivery.api.dto.LocationDTO loc = new com.umdelivery.api.dto.LocationDTO();
            loc.setId(entity.getPickupLocation().getId());
            loc.setName(entity.getPickupLocation().getName());
            loc.setCode(entity.getPickupLocation().getCode());
            loc.setLatitude(entity.getPickupLocation().getLatitude());
            loc.setLongitude(entity.getPickupLocation().getLongitude());
            dto.setPickupLocation(loc);
        }

        if (entity.getDeliveryLocation() != null) {
            com.umdelivery.api.dto.LocationDTO loc = new com.umdelivery.api.dto.LocationDTO();
            loc.setId(entity.getDeliveryLocation().getId());
            loc.setName(entity.getDeliveryLocation().getName());
            loc.setCode(entity.getDeliveryLocation().getCode());
            loc.setLatitude(entity.getDeliveryLocation().getLatitude());
            loc.setLongitude(entity.getDeliveryLocation().getLongitude());
            dto.setDeliveryLocation(loc);
        }

        if (entity.getAssignedDriver() != null) {
            com.umdelivery.api.dto.DriverDTO driver = new com.umdelivery.api.dto.DriverDTO();
            driver.setId(entity.getAssignedDriver().getId());
            driver.setDriverCode(entity.getAssignedDriver().getDriverCode());
            driver.setName(entity.getAssignedDriver().getName());
            driver.setStatus(entity.getAssignedDriver().getStatus());
            // Avoid lazy loading current location unless necessary. Order list view usually
            // just needs driver name/code.
            // If we fetch driver, we fetched it with JOIN FETCH o.assignedDriver.
            // But we did not fetch d.currentLocation. So leaving it null is safe and
            // correct.
            dto.setAssignedDriver(driver);
        }

        return dto;
    }
}
