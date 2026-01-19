package com.umdelivery.api.controller;

import com.umdelivery.api.entity.BidEntity;
import com.umdelivery.api.service.BidService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.*;

@RestController
@RequestMapping("/bids")
public class BidController {

    private final BidService bidService;
    private final com.umdelivery.api.service.CurrentUserService currentUserService;
    private final com.umdelivery.api.repository.OrderRepository orderRepository;

    public BidController(BidService bidService,
            com.umdelivery.api.service.CurrentUserService currentUserService,
            com.umdelivery.api.repository.OrderRepository orderRepository) {
        this.bidService = bidService;
        this.currentUserService = currentUserService;
        this.orderRepository = orderRepository;
    }

    @GetMapping("/order/{orderId}")
    public ResponseEntity<Object> getBidsForOrder(@PathVariable("orderId") UUID orderId) {
        // SECURITY CHECK: Authorization
        com.umdelivery.api.entity.UserEntity currentUser = currentUserService.getCurrentUser().orElse(null);
        if (currentUser == null)
            return ResponseEntity.status(401).build();

        if (!currentUserService.isAdmin()) {
            // Must be the Order Sender
            com.umdelivery.api.entity.OrderEntity order = orderRepository.findById(orderId).orElse(null);
            if (order == null)
                return ResponseEntity.notFound().build();

            // INVARIANT: Legacy orders (null sender) must never be accessible to non-admins
            if (order.getSender() == null) {
                return ResponseEntity.status(403)
                        .body(Map.of("error", "Legacy order - contact admin"));
            }

            if (!order.getSender().getId().equals(currentUser.getId())) {
                return ResponseEntity.status(403)
                        .body(Map.of("error", "Access denied: You are not the sender of this order"));
            }
        }

        List<BidEntity> bids = bidService.getBidsForOrder(orderId);
        List<Map<String, Object>> response = new ArrayList<>();
        for (BidEntity bid : bids) {
            response.add(bidToMap(bid));
        }
        return ResponseEntity.ok(response);
    }

    @PostMapping("/place")
    public ResponseEntity<Map<String, Object>> placeBid(@RequestBody Map<String, Object> request) {
        try {
            Object orderIdObj = request.get("orderId");
            Object amountObj = request.get("amount");
            // IGNORE driverId from request, as per security audit

            if (orderIdObj == null || amountObj == null) {
                return ResponseEntity.badRequest().body(Map.of("error", "orderId and amount are required"));
            }

            UUID orderId = UUID.fromString(orderIdObj.toString());
            Double amount = Double.valueOf(amountObj.toString());

            // driverId is derived from SecurityContext inside service
            BidEntity bid = bidService.placeBid(orderId, amount);
            return ResponseEntity.ok(bidToMap(bid));
        } catch (IllegalArgumentException | IllegalStateException e) {
            return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
        }
    }

    @PostMapping("/{bidId}/accept")
    public ResponseEntity<Map<String, Object>> acceptBid(@PathVariable("bidId") UUID bidId) {
        try {
            BidEntity bid = bidService.acceptBid(bidId);
            return ResponseEntity.ok(bidToMap(bid));
        } catch (SecurityException e) {
            return ResponseEntity.status(403).body(Map.of("error", e.getMessage()));
        } catch (IllegalArgumentException | IllegalStateException e) {
            return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
        }
    }

    @PostMapping("/{bidId}/reject")
    public ResponseEntity<Map<String, Object>> rejectBid(@PathVariable("bidId") UUID bidId) {
        try {
            BidEntity bid = bidService.rejectBid(bidId);
            return ResponseEntity.ok(bidToMap(bid));
        } catch (SecurityException e) {
            return ResponseEntity.status(403).body(Map.of("error", e.getMessage()));
        } catch (IllegalArgumentException | IllegalStateException e) {
            return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
        }
    }

    private Map<String, Object> bidToMap(BidEntity bid) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", bid.getId());
        map.put("orderId", bid.getOrder().getId());
        map.put("driverId", bid.getDriver().getId());
        map.put("driverName", bid.getDriver().getName());
        map.put("amount", bid.getAmount());
        map.put("status", bid.getStatus());
        map.put("createdAt", bid.getCreatedAt());
        return map;
    }
}
