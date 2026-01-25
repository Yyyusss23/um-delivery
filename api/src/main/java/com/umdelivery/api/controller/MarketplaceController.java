package com.umdelivery.api.controller;

import com.umdelivery.api.entity.OrderEntity;
import com.umdelivery.api.repository.OrderRepository;
import com.umdelivery.api.service.BidService;
import com.umdelivery.api.service.CurrentUserService;
import com.umdelivery.api.service.OrderAssignmentService;
import org.springframework.http.ResponseEntity;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.web.bind.annotation.*;

import java.util.*;

/**
 * REST controller for Driver Marketplace operations.
 * 
 * Handles order discovery and acceptance flows for drivers.
 * Extracted from OrderController for better separation of concerns.
 */
@RestController
@RequestMapping("/marketplace")
public class MarketplaceController {

    private final OrderRepository orderRepository;
    private final OrderAssignmentService orderAssignmentService;
    private final CurrentUserService currentUserService;
    private final BidService bidService;
    private final SimpMessagingTemplate messagingTemplate;

    public MarketplaceController(
            OrderRepository orderRepository,
            OrderAssignmentService orderAssignmentService,
            CurrentUserService currentUserService,
            BidService bidService,
            SimpMessagingTemplate messagingTemplate) {
        this.orderRepository = orderRepository;
        this.orderAssignmentService = orderAssignmentService;
        this.currentUserService = currentUserService;
        this.bidService = bidService;
        this.messagingTemplate = messagingTemplate;
    }

    /**
     * GET /marketplace/available - List available orders for drivers.
     * 
     * Returns all pending orders without an assigned driver.
     * Drivers use this to browse the marketplace.
     *
     * @return List of available orders
     */
    @GetMapping("/available")
    public ResponseEntity<List<Map<String, Object>>> getAvailableOrders() {
        // Use Scoped Query instead of fetching all
        List<OrderEntity> availableOrders = orderRepository.findAvailableOrdersWithRelations();
        List<Map<String, Object>> result = new ArrayList<>();

        for (OrderEntity order : availableOrders) {
            result.add(orderToMap(order));
        }
        return ResponseEntity.ok(result);
    }

    /**
     * POST /marketplace/{id}/accept - Driver accepts an order.
     * 
     * Atomically assigns the order to the authenticated driver.
     * Uses optimistic locking to prevent race conditions.
     *
     * @param id      Order UUID
     * @param request Optional request body (currently unused, kept for future
     *                extension)
     * @return Assignment result with order details
     */
    @PostMapping("/{id}/accept")
    public ResponseEntity<Map<String, Object>> acceptOrder(
            @PathVariable("id") UUID id,
            @RequestBody(required = false) Map<String, String> request) {

        // SECURITY: Derive driver from Auth Context
        com.umdelivery.api.entity.DriverEntity currentDriver = currentUserService.requireDriver();

        try {
            // Use OrderAssignmentService for atomic assignment
            orderAssignmentService.assignOrder(id, currentDriver.getId());

            // Clean up any pending bids for this order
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

    /**
     * Convert OrderEntity to a Map for JSON serialization.
     * Mirrors OrderController.orderToMap() for consistency.
     */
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
        map.put("offerPrice", entity.getOfferPrice());
        map.put("status", entity.getStatus());
        map.put("assignedDriver", entity.getAssignedDriver() != null
                ? entity.getAssignedDriver().getDriverCode()
                : null);
        map.put("orderTime", entity.getOrderTime());
        map.put("createdAt", entity.getCreatedAt());
        map.put("updatedAt", entity.getUpdatedAt());
        return map;
    }
}
