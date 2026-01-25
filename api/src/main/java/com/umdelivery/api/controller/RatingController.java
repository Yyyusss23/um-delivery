package com.umdelivery.api.controller;

import com.umdelivery.api.entity.OrderEntity;
import com.umdelivery.api.entity.RatingEntity;
import com.umdelivery.api.repository.OrderRepository;
import com.umdelivery.api.repository.RatingRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.*;

/**
 * REST controller for order ratings.
 * Extracted from OrderController for better separation of concerns.
 */
@RestController
@RequestMapping("/orders")
public class RatingController {

    private final OrderRepository orderRepository;
    private final RatingRepository ratingRepository;

    public RatingController(OrderRepository orderRepository, RatingRepository ratingRepository) {
        this.orderRepository = orderRepository;
        this.ratingRepository = ratingRepository;
    }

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

        // Check what ratings are missing (manual loop instead of streams)
        boolean senderRated = false;
        boolean driverRated = false;
        for (RatingEntity r : ratings) {
            if ("sender".equals(r.getRaterType()))
                senderRated = true;
            if ("driver".equals(r.getRaterType()))
                driverRated = true;
        }

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("ratings", ratingsList);
        response.put("senderRated", senderRated);
        response.put("driverRated", driverRated);

        return ResponseEntity.ok(response);
    }
}
