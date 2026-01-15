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

    public BidController(BidService bidService) {
        this.bidService = bidService;
    }

    @GetMapping("/order/{orderId}")
    public ResponseEntity<List<Map<String, Object>>> getBidsForOrder(@PathVariable UUID orderId) {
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
            Object driverIdObj = request.get("driverId");
            Object amountObj = request.get("amount");

            if (orderIdObj == null || driverIdObj == null || amountObj == null) {
                return ResponseEntity.badRequest().body(Map.of("error", "orderId, driverId, and amount are required"));
            }

            UUID orderId = UUID.fromString(orderIdObj.toString());
            // driverId might be a String code (e.g. DR-123) or UUID, let service handle it
            Object driverIdentifier = driverIdObj;
            Double amount = Double.valueOf(amountObj.toString());

            BidEntity bid = bidService.placeBid(orderId, driverIdentifier, amount);
            return ResponseEntity.ok(bidToMap(bid));
        } catch (IllegalArgumentException | IllegalStateException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @PostMapping("/{bidId}/accept")
    public ResponseEntity<Map<String, Object>> acceptBid(@PathVariable UUID bidId) {
        try {
            BidEntity bid = bidService.acceptBid(bidId);
            return ResponseEntity.ok(bidToMap(bid));
        } catch (IllegalArgumentException | IllegalStateException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @PostMapping("/{bidId}/reject")
    public ResponseEntity<Map<String, Object>> rejectBid(@PathVariable UUID bidId) {
        try {
            BidEntity bid = bidService.rejectBid(bidId);
            return ResponseEntity.ok(bidToMap(bid));
        } catch (IllegalArgumentException | IllegalStateException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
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
