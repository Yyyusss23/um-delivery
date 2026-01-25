package com.umdelivery.api.controller;

import com.umdelivery.api.entity.BidEntity;
import com.umdelivery.api.service.BidService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.*;

import com.umdelivery.api.security.policy.AuthorizationService;
import com.umdelivery.api.security.policy.Action;
import com.umdelivery.api.security.policy.ResourceType;

@RestController
@RequestMapping("/bids")
public class BidController {

    private final BidService bidService;
    private final com.umdelivery.api.service.CurrentUserService currentUserService;
    private final com.umdelivery.api.repository.OrderRepository orderRepository;
    private final AuthorizationService authorizationService;

    public BidController(BidService bidService,
            com.umdelivery.api.service.CurrentUserService currentUserService,
            com.umdelivery.api.repository.OrderRepository orderRepository,
            AuthorizationService authorizationService) {
        this.bidService = bidService;
        this.currentUserService = currentUserService;
        this.orderRepository = orderRepository;
        this.authorizationService = authorizationService;
    }

    @GetMapping("/order/{orderId}")
    public ResponseEntity<List<com.umdelivery.api.dto.BidDTO>> getBidsForOrder(@PathVariable("orderId") UUID orderId) {
        // SECURITY CHECK: Delegated to Policy (Views Bids)
        authorizationService.authorize(Action.VIEW_BIDS, ResourceType.ORDER, orderId);

        List<BidEntity> bids = bidService.getBidsForOrder(orderId);
        List<com.umdelivery.api.dto.BidDTO> response = new ArrayList<>();
        for (BidEntity bid : bids) {
            response.add(toDTO(bid));
        }
        return ResponseEntity.ok(response);
    }

    @PostMapping("/place")
    public ResponseEntity<Map<String, Object>> placeBid(@RequestBody Map<String, Object> request) {
        try {
            Object orderIdObj = request.get("orderId");
            Object amountObj = request.get("amount");

            if (orderIdObj == null || amountObj == null) {
                return ResponseEntity.badRequest().body(Map.of("error", "orderId and amount are required"));
            }

            UUID orderId = UUID.fromString(orderIdObj.toString());
            Double amount = Double.valueOf(amountObj.toString());

            // SECURITY CHECK: Delegated to Policy (Place Bid)
            authorizationService.authorize(Action.PLACE_BID, ResourceType.ORDER, orderId);

            BidEntity bid = bidService.placeBid(orderId, amount);
            return ResponseEntity.ok(Map.of("success", true, "bid", toDTO(bid)));
        } catch (IllegalArgumentException | IllegalStateException e) {
            return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
        }
    }

    @PostMapping("/{bidId}/accept")
    public ResponseEntity<Map<String, Object>> acceptBid(@PathVariable("bidId") UUID bidId) {
        try {
            // SECURITY CHECK: Delegated to Policy (Accept Bid)
            authorizationService.authorize(Action.ACCEPT_BID, ResourceType.BID, bidId);
            BidEntity bid = bidService.acceptBid(bidId);
            return ResponseEntity.ok(Map.of("success", true, "bid", toDTO(bid)));
        } catch (SecurityException e) {
            return ResponseEntity.status(403).body(Map.of("error", e.getMessage()));
        } catch (IllegalArgumentException | IllegalStateException e) {
            return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
        }
    }

    @PostMapping("/{bidId}/reject")
    public ResponseEntity<Map<String, Object>> rejectBid(@PathVariable("bidId") UUID bidId) {
        try {
            // SECURITY CHECK: Delegated to Policy (Reject Bid)
            authorizationService.authorize(Action.REJECT_BID, ResourceType.BID, bidId);
            BidEntity bid = bidService.rejectBid(bidId);
            return ResponseEntity.ok(Map.of("success", true, "bid", toDTO(bid)));
        } catch (SecurityException e) {
            return ResponseEntity.status(403).body(Map.of("error", e.getMessage()));
        } catch (IllegalArgumentException | IllegalStateException e) {
            return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
        }
    }

    private com.umdelivery.api.dto.BidDTO toDTO(BidEntity bid) {
        com.umdelivery.api.dto.BidDTO dto = new com.umdelivery.api.dto.BidDTO();
        dto.setId(bid.getId());
        dto.setOrderId(bid.getOrder().getId());
        dto.setDriverId(bid.getDriver().getId());
        // Careful with name, might be lazy. If we fetched just Bid, did we fetch
        // Driver?
        // BidRepository methods need verification.
        // Assuming getting driver name is required.
        dto.setDriverName(bid.getDriver().getName());
        dto.setAmount(bid.getAmount());
        dto.setStatus(bid.getStatus());
        dto.setCreatedAt(bid.getCreatedAt());
        return dto;
    }
}
