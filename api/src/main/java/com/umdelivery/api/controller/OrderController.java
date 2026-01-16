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

    public OrderController(OrderRepository orderRepository,
            LocationRepository locationRepository,
            PersistenceService persistenceService,
            RatingRepository ratingRepository) {
        this.orderRepository = orderRepository;
        this.locationRepository = locationRepository;
        this.persistenceService = persistenceService;
        this.ratingRepository = ratingRepository;
    }

    /**
     * GET /orders - Get all orders
     * Implements manual filtering and sorting.
     */
    @GetMapping
    public ResponseEntity<Map<String, Object>> getAllOrders(
            @RequestParam(value = "status", required = false) String status,
            @RequestParam(value = "q", required = false) String q,
            @RequestParam(value = "driverCode", required = false) String driverCode) {

        // Fetch raw list from DB (Framework usage allowed)
        List<OrderEntity> allOrders = orderRepository.findAllWithRelations();

        // Manual Filtering
        List<OrderEntity> filtered = new ArrayList<>();
        for (OrderEntity order : allOrders) {
            boolean matches = true;

            // Filter by Status
            if (status != null && !status.isEmpty()) {
                if (!order.getStatus().equalsIgnoreCase(status)) {
                    matches = false;
                }
            }

            // Filter by Driver Code
            if (matches && driverCode != null && !driverCode.isEmpty()) {
                if (order.getAssignedDriver() == null
                        || !order.getAssignedDriver().getDriverCode().equals(driverCode)) {
                    matches = false;
                }
            }

            // Filter by Query (Order code or Student name)
            if (matches && q != null && !q.isEmpty()) {
                String query = q.toLowerCase();
                boolean codeMatch = order.getOrderCode().toLowerCase().contains(query);
                boolean nameMatch = order.getStudentName().toLowerCase().contains(query);
                if (!codeMatch && !nameMatch) {
                    matches = false;
                }
            }

            if (matches) {
                filtered.add(order);
            }
        }

        // Manual Sorting (Merge Sort by CreatedAt desc)
        OrderEntity[] orderArray = filtered.toArray(new OrderEntity[0]);
        mergeSort(orderArray, 0, orderArray.length - 1);

        // Convert to response map using manual loop
        List<Map<String, Object>> responseList = new ArrayList<>();
        for (OrderEntity order : orderArray) {
            responseList.add(orderToMap(order));
        }

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("orders", responseList);
        response.put("count", responseList.size());

        return ResponseEntity.ok(response);
    }

    // --- Custom Merge Sort Implementation ---

    private void mergeSort(OrderEntity[] arr, int left, int right) {
        if (left < right) {
            int mid = (left + right) / 2;
            mergeSort(arr, left, mid);
            mergeSort(arr, mid + 1, right);
            merge(arr, left, mid, right);
        }
    }

    private void merge(OrderEntity[] arr, int left, int mid, int right) {
        int n1 = mid - left + 1;
        int n2 = right - mid;

        OrderEntity[] L = new OrderEntity[n1];
        OrderEntity[] R = new OrderEntity[n2];

        for (int i = 0; i < n1; ++i)
            L[i] = arr[left + i];
        for (int j = 0; j < n2; ++j)
            R[j] = arr[mid + 1 + j];

        int i = 0, j = 0;
        int k = left;
        while (i < n1 && j < n2) {
            // Sort Descending by CreatedAt (Newest first)
            OffsetDateTime d1 = L[i].getCreatedAt();
            OffsetDateTime d2 = R[j].getCreatedAt();

            // If d1 >= d2, place L[i] first (descending)
            if (d1 != null && d2 != null && d1.compareTo(d2) >= 0) {
                arr[k] = L[i];
                i++;
            } else if (d1 == null) {
                // nulls last
                arr[k] = R[j];
                j++;
            } else {
                arr[k] = R[j];
                j++;
            }
            k++;
        }

        while (i < n1) {
            arr[k] = L[i];
            i++;
            k++;
        }

        while (j < n2) {
            arr[k] = R[j];
            j++;
            k++;
        }
    }

    @GetMapping("/{id}")
    public ResponseEntity<Map<String, Object>> getOrderById(@PathVariable("id") UUID id) {
        OrderEntity order = orderRepository.findById(id).orElse(null);
        if (order == null) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(orderToMap(order));
    }

    @GetMapping("/{id}/track")
    public ResponseEntity<Map<String, Object>> trackOrder(@PathVariable("id") UUID id) {
        OrderEntity order = orderRepository.findById(id).orElse(null);
        if (order == null) {
            return ResponseEntity.notFound().build();
        }

        Map<String, Object> track = new LinkedHashMap<>();
        track.put("orderId", order.getId());
        track.put("status", order.getStatus());
        track.put("lastUpdate", order.getUpdatedAt());

        // Pickup Coords
        if (order.getPickupLocation() != null) {
            Map<String, Double> pickup = new HashMap<>();
            pickup.put("lat", order.getPickupLocation().getLatitude());
            pickup.put("lng", order.getPickupLocation().getLongitude());
            track.put("pickupCoords", pickup);
        }

        // Delivery Coords
        if (order.getDeliveryLocation() != null) {
            Map<String, Double> delivery = new HashMap<>();
            delivery.put("lat", order.getDeliveryLocation().getLatitude());
            delivery.put("lng", order.getDeliveryLocation().getLongitude());
            track.put("deliveryCoords", delivery);
        }

        // Driver Location
        if (order.getAssignedDriver() != null && order.getAssignedDriver().getCurrentLocation() != null) {
            Map<String, Double> driverLoc = new HashMap<>();
            driverLoc.put("lat", order.getAssignedDriver().getCurrentLocation().getLatitude());
            driverLoc.put("lng", order.getAssignedDriver().getCurrentLocation().getLongitude());
            track.put("driverLocation", driverLoc);
        }

        // Estimated Arrival (Mock calculation based on distance/speed would go here)
        // For now, adding 15 mins to updated time if delivering
        // Estimated Arrival (Mock calculation based on distance/speed would go here)
        // For now, adding 15 mins to updated time if delivering
        if ("delivering".equals(order.getStatus())) {
            track.put("estimatedArrival", OffsetDateTime.now().plusMinutes(15));
        }

        // Real Route Path
        try {
            List<String> pathCodes = persistenceService.getPathForOrder(order);
            List<Map<String, Double>> routePath = new ArrayList<>();
            for (String code : pathCodes) {
                locationRepository.findByCode(code).ifPresent(loc -> {
                    Map<String, Double> point = new HashMap<>();
                    point.put("lat", loc.getLatitude());
                    point.put("lng", loc.getLongitude());
                    routePath.add(point);
                });
            }
            track.put("routePath", routePath);
        } catch (Exception e) {
            // Fallback to empty path if calculation fails
            track.put("routePath", new ArrayList<>());
        }

        return ResponseEntity.ok(track);
    }

    @PostMapping
    public ResponseEntity<Map<String, Object>> createOrder(@RequestBody Map<String, Object> request) {
        String orderCode = (String) request.get("orderCode");
        String studentName = (String) request.get("studentName");
        String pickupCode = (String) request.get("pickupLocation");
        String deliveryCode = (String) request.get("deliveryLocation");
        Integer priority = (Integer) request.getOrDefault("priority", 2);

        if (orderCode == null || studentName == null || pickupCode == null || deliveryCode == null) {
            Map<String, Object> err = new HashMap<>();
            err.put("error", "orderCode, studentName, pickupLocation, and deliveryLocation are required");
            return ResponseEntity.badRequest().body(err);
        }

        if (orderRepository.existsByOrderCode(orderCode)) {
            Map<String, Object> err = new HashMap<>();
            err.put("error", "Order code already exists");
            return ResponseEntity.badRequest().body(err);
        }

        LocationEntity pickupLocation = locationRepository.findByCode(pickupCode)
                .orElseThrow(() -> new IllegalArgumentException("Pickup location not found: " + pickupCode));
        LocationEntity deliveryLocation = locationRepository.findByCode(deliveryCode)
                .orElseThrow(() -> new IllegalArgumentException("Delivery location not found: " + deliveryCode));

        String description = (String) request.get("description");
        Boolean requiresCare = (Boolean) request.getOrDefault("requiresCare", false);

        Double offerPrice = null;
        if (request.get("offerPrice") != null) {
            offerPrice = Double.valueOf(request.get("offerPrice").toString());
        }

        OrderEntity order = new OrderEntity();
        order.setOrderCode(orderCode);
        order.setStudentName(studentName);
        order.setPickupLocation(pickupLocation);
        order.setDeliveryLocation(deliveryLocation);
        order.setPriority(priority);
        order.setDescription(description);
        order.setRequiresCare(requiresCare);
        order.setOfferPrice(offerPrice);
        order.setStatus("pending");
        order.setCreatedAt(OffsetDateTime.now());
        order.setUpdatedAt(OffsetDateTime.now());

        order = orderRepository.save(order);
        persistenceService.saveOrder(order);

        return ResponseEntity.ok(orderToMap(order));
    }

    @PostMapping("/{id}/assign")
    public ResponseEntity<Map<String, Object>> assignOrder(
            @PathVariable("id") UUID id,
            @RequestBody Map<String, String> request) {

        String driverIdStr = request.get("driverId");
        if (driverIdStr == null || driverIdStr.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("message", "driverId is required"));
        }

        // driverId might be a String code or UUID, let service handle it
        Object driverIdentifier = driverIdStr;

        try {
            PathResult pathResult = persistenceService.assignOrder(id, driverIdentifier);

            OrderEntity order = orderRepository.findById(id).orElse(null);

            // Manual Map construction
            Map<String, Object> routeMap = new LinkedHashMap<>();
            // Convert MyLinkedList to Java List for JSON response compatibility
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
        } catch (IllegalArgumentException | IllegalStateException e) {
            return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
        }
    }

    @PostMapping("/{id}/complete")
    public ResponseEntity<Map<String, Object>> completeOrder(@PathVariable("id") UUID id) {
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

    @PostMapping("/{id}/cancel")
    public ResponseEntity<Map<String, Object>> cancelOrder(@PathVariable("id") UUID id) {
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

    // Status transitions
    @PostMapping("/{id}/picked-up")
    public ResponseEntity<Map<String, Object>> markPickedUp(@PathVariable("id") UUID id) {
        try {
            return handleStatus(id, "picked_up", "assigned");
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @PostMapping("/{id}/delivering")
    public ResponseEntity<Map<String, Object>> markDelivering(@PathVariable("id") UUID id) {
        try {
            return handleStatus(id, "delivering", "picked_up");
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @PostMapping("/{id}/delivered")
    public ResponseEntity<Map<String, Object>> markDelivered(@PathVariable("id") UUID id) {
        try {
            OrderEntity order = orderRepository.findById(id)
                    .orElseThrow(() -> new IllegalArgumentException("Order not found"));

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

            return ResponseEntity.ok(Map.of(
                    "success", true,
                    "order", orderToMap(order)));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @PostMapping("/{id}/failed")
    public ResponseEntity<Map<String, Object>> markFailed(
            @PathVariable("id") UUID id,
            @RequestBody(required = false) Map<String, String> request) {
        try {
            OrderEntity order = orderRepository.findById(id)
                    .orElseThrow(() -> new IllegalArgumentException("Order not found"));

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

            Map<String, Object> response = new LinkedHashMap<>();
            response.put("success", true);
            response.put("order", orderToMap(order));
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
            OrderEntity order = orderRepository.findById(id)
                    .orElseThrow(() -> new IllegalArgumentException("Order not found"));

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

            return ResponseEntity.ok(Map.of(
                    "success", true,
                    "order", orderToMap(order)));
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

        return ResponseEntity.ok(Map.of(
                "success", true,
                "order", orderToMap(order)));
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

        String driverIdStr = request.get("driverId");
        if (driverIdStr == null || driverIdStr.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("error", "driverId is required"));
        }

        try {
            // Check if order exists and is available
            OrderEntity order = orderRepository.findById(id)
                    .orElseThrow(() -> new IllegalArgumentException("Order not found"));

            if (!"pending".equalsIgnoreCase(order.getStatus()) || order.getAssignedDriver() != null) {
                return ResponseEntity.badRequest().body(Map.of("error", "Order is no longer available"));
            }

            // Find driver - let service handle lookup by ID or Code
            Object driverIdentifier = driverIdStr;

            // NOTE: persistenceService.assignOrder does basic assignment logic
            persistenceService.assignOrder(id, driverIdentifier);

            // Refetch order to get updated state
            order = orderRepository.findById(id).orElse(null);

            return ResponseEntity.ok(Map.of(
                    "success", true,
                    "message", "Order accepted successfully",
                    "order", order != null ? orderToMap(order) : new HashMap<>()));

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
