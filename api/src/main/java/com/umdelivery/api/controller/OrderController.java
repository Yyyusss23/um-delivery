package com.umdelivery.api.controller;

import com.umdelivery.api.entity.LocationEntity;
import com.umdelivery.api.entity.OrderEntity;
import com.umdelivery.api.repository.LocationRepository;
import com.umdelivery.api.repository.OrderRepository;
import com.umdelivery.api.service.PersistenceService;
import com.umdelivery.core.graph.PathResult;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.*;

/**
 * REST controller for order management.
 */
@RestController
@RequestMapping("/orders")
public class OrderController {

    private final OrderRepository orderRepository;
    private final LocationRepository locationRepository;
    private final PersistenceService persistenceService;

    public OrderController(OrderRepository orderRepository,
            LocationRepository locationRepository,
            PersistenceService persistenceService) {
        this.orderRepository = orderRepository;
        this.locationRepository = locationRepository;
        this.persistenceService = persistenceService;
    }

    /**
     * GET /orders - Get all orders (?status=, ?q=)
     */
    @GetMapping
    public ResponseEntity<Map<String, Object>> getAllOrders(
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String q) {

        List<OrderEntity> orders;

        if (q != null && !q.isEmpty()) {
            orders = orderRepository.searchByQuery(q);
        } else if (status != null && !status.isEmpty()) {
            orders = orderRepository.findByStatusWithRelations(status.toLowerCase());
        } else {
            orders = orderRepository.findAllWithRelations();
        }

        List<Map<String, Object>> orderList = orders.stream()
                .map(this::orderToMap)
                .toList();

        return ResponseEntity.ok(Map.of(
                "orders", orderList,
                "count", orderList.size()));
    }

    /**
     * GET /orders/{id} - Get order by ID
     */
    @GetMapping("/{id}")
    public ResponseEntity<Map<String, Object>> getOrderById(@PathVariable UUID id) {
        OrderEntity order = orderRepository.findById(id).orElse(null);
        if (order == null) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(orderToMap(order));
    }

    /**
     * POST /orders - Create a new order
     */
    @PostMapping
    public ResponseEntity<Map<String, Object>> createOrder(@RequestBody Map<String, Object> request) {
        String orderCode = (String) request.get("orderCode");
        String studentName = (String) request.get("studentName");
        String pickupCode = (String) request.get("pickupLocation");
        String deliveryCode = (String) request.get("deliveryLocation");
        Integer priority = (Integer) request.getOrDefault("priority", 2);

        if (orderCode == null || studentName == null || pickupCode == null || deliveryCode == null) {
            return ResponseEntity.badRequest().body(Map.of(
                    "error", "orderCode, studentName, pickupLocation, and deliveryLocation are required"));
        }

        if (orderRepository.existsByOrderCode(orderCode)) {
            return ResponseEntity.badRequest().body(Map.of("error", "Order code already exists"));
        }

        LocationEntity pickupLocation = locationRepository.findByCode(pickupCode)
                .orElseThrow(() -> new IllegalArgumentException("Pickup location not found: " + pickupCode));
        LocationEntity deliveryLocation = locationRepository.findByCode(deliveryCode)
                .orElseThrow(() -> new IllegalArgumentException("Delivery location not found: " + deliveryCode));

        OrderEntity order = new OrderEntity();
        order.setOrderCode(orderCode);
        order.setStudentName(studentName);
        order.setPickupLocation(pickupLocation);
        order.setDeliveryLocation(deliveryLocation);
        order.setPriority(priority);
        order.setStatus("pending");

        order = orderRepository.save(order);

        return ResponseEntity.ok(Map.of(
                "message", "Order created successfully",
                "order", orderToMap(order)));
    }

    /**
     * POST /orders/{id}/assign?riderId= - Assign order to rider
     * Returns path computed by Dijkstra
     */
    @PostMapping("/{id}/assign")
    public ResponseEntity<Map<String, Object>> assignOrder(
            @PathVariable UUID id,
            @RequestParam UUID riderId) {

        try {
            PathResult pathResult = persistenceService.assignOrder(id, riderId);

            OrderEntity order = orderRepository.findById(id).orElse(null);

            return ResponseEntity.ok(Map.of(
                    "message", "Order assigned successfully",
                    "order", order != null ? orderToMap(order) : Map.of(),
                    "route", Map.of(
                            "path", pathResult.getPath(),
                            "totalDistance", pathResult.getTotalDistance())));
        } catch (IllegalArgumentException | IllegalStateException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    /**
     * POST /orders/{id}/complete - Complete an order
     */
    @PostMapping("/{id}/complete")
    public ResponseEntity<Map<String, Object>> completeOrder(@PathVariable UUID id) {
        try {
            persistenceService.completeOrder(id);
            OrderEntity order = orderRepository.findById(id).orElse(null);

            return ResponseEntity.ok(Map.of(
                    "message", "Order completed successfully",
                    "order", order != null ? orderToMap(order) : Map.of()));
        } catch (IllegalArgumentException | IllegalStateException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    /**
     * POST /orders/{id}/cancel - Cancel an order
     */
    @PostMapping("/{id}/cancel")
    public ResponseEntity<Map<String, Object>> cancelOrder(@PathVariable UUID id) {
        try {
            persistenceService.cancelOrder(id);
            OrderEntity order = orderRepository.findById(id).orElse(null);

            return ResponseEntity.ok(Map.of(
                    "message", "Order cancelled successfully",
                    "order", order != null ? orderToMap(order) : Map.of()));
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
                ? entity.getPickupLocation().getCode()
                : null);
        map.put("deliveryLocation", entity.getDeliveryLocation() != null
                ? entity.getDeliveryLocation().getCode()
                : null);
        map.put("priority", entity.getPriority());
        map.put("status", entity.getStatus());
        map.put("assignedRider", entity.getAssignedRider() != null
                ? entity.getAssignedRider().getRiderCode()
                : null);
        map.put("orderTime", entity.getOrderTime());
        map.put("createdAt", entity.getCreatedAt());
        map.put("updatedAt", entity.getUpdatedAt());
        return map;
    }
}
