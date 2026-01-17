package com.umdelivery.api.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.umdelivery.api.entity.*;
import com.umdelivery.api.repository.*;
import com.umdelivery.core.graph.*;
import com.umdelivery.core.model.*;
import com.umdelivery.core.service.DispatchService;
import com.umdelivery.core.store.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;
import java.util.ArrayList;
import java.util.List;

/**
 * Service that bridges database persistence with core logic.
 * REWRITTEN: Strict no-library for logic sequences.
 */
@Service
public class PersistenceService {

    // private static final Logger log =
    // LoggerFactory.getLogger(PersistenceService.class);

    private final LocationRepository locationRepository;
    private final RouteRepository routeRepository;
    private final DriverRepository driverRepository;
    private final OrderRepository orderRepository;
    private final DispatchEventRepository dispatchEventRepository;
    private final RatingRepository ratingRepository;
    private final ObjectMapper objectMapper;

    // Analytics Methods

    // Analytics Methods using Custom Data Structures internally

    public List<java.util.Map<String, Object>> getRevenueStats() {
        com.umdelivery.core.ds.MyArrayList<com.umdelivery.core.ds.MyHashMap<String, Object>> revenueData = new com.umdelivery.core.ds.MyArrayList<>();

        // Initialize map for 7 days
        com.umdelivery.core.ds.MyHashMap<String, Double> weeklyRevenue = new com.umdelivery.core.ds.MyHashMap<>();
        String[] days = { "Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun" };
        for (String day : days) {
            weeklyRevenue.put(day, 0.0);
        }

        // Calculate real revenue from delivered orders
        for (OrderEntity order : orderRepository.findAll()) {
            if ("delivered".equals(order.getStatus()) && order.getOfferPrice() != null) {
                // Simple mapping for demo: Day of week from created_at
                java.time.OffsetDateTime date = order.getCreatedAt();
                if (date != null) {
                    java.time.DayOfWeek dow = date.getDayOfWeek();
                    // Using full locale for safety
                    String dayStr = dow.getDisplayName(java.time.format.TextStyle.SHORT, java.util.Locale.ENGLISH);

                    Double current = weeklyRevenue.get(dayStr);
                    if (current != null) {
                        weeklyRevenue.put(dayStr, current + order.getOfferPrice());
                    }
                }
            }
        }

        // Convert to response format
        for (String day : days) {
            com.umdelivery.core.ds.MyHashMap<String, Object> entry = new com.umdelivery.core.ds.MyHashMap<>();
            entry.put("name", day);
            Double val = weeklyRevenue.get(day);
            entry.put("revenue", val != null ? val.intValue() : 0);
            revenueData.add(entry);
        }

        // Convert to standard List<Map>
        List<java.util.Map<String, Object>> result = new ArrayList<>();
        for (com.umdelivery.core.ds.MyHashMap<String, Object> myMap : revenueData) {
            java.util.Map<String, Object> javaMap = new java.util.HashMap<>();
            for (com.umdelivery.core.ds.MyHashMap.Entry<String, Object> e : myMap.entrySet()) {
                javaMap.put(e.getKey(), e.getValue());
            }
            result.add(javaMap);
        }
        return result;
    }

    public List<java.util.Map<String, Object>> getActivityStats() {
        com.umdelivery.core.ds.MyArrayList<com.umdelivery.core.ds.MyHashMap<String, Object>> activityData = new com.umdelivery.core.ds.MyArrayList<>();

        // Initialize 24 hour buckets
        int[] hourlyCounts = new int[24];

        // Calculate real hourly density
        // For "Last 24h", we should filter. For simple demo, we map all orders to hour
        // of day.
        for (OrderEntity order : orderRepository.findAll()) {
            if (order.getCreatedAt() != null) {
                int hour = order.getCreatedAt().getHour();
                if (hour >= 0 && hour < 24) {
                    hourlyCounts[hour]++;
                }
            }
        }

        for (int i = 0; i < 24; i++) {
            com.umdelivery.core.ds.MyHashMap<String, Object> entry = new com.umdelivery.core.ds.MyHashMap<>();
            entry.put("hour", String.format("%02d:00", i));
            entry.put("orders", hourlyCounts[i]);
            activityData.add(entry);
        }

        List<java.util.Map<String, Object>> result = new ArrayList<>();
        for (com.umdelivery.core.ds.MyHashMap<String, Object> myMap : activityData) {
            java.util.Map<String, Object> javaMap = new java.util.HashMap<>();
            for (com.umdelivery.core.ds.MyHashMap.Entry<String, Object> e : myMap.entrySet()) {
                javaMap.put(e.getKey(), e.getValue());
            }
            result.add(javaMap);
        }
        return result;
    }

    public List<java.util.Map<String, Object>> getDriverPerformance() {
        com.umdelivery.core.ds.MyArrayList<com.umdelivery.core.ds.MyHashMap<String, Object>> performanceData = new com.umdelivery.core.ds.MyArrayList<>();

        for (DriverEntity driver : driverRepository.findAll()) {
            // Only show ACTIVE drivers in leaderboard
            if (!"active".equalsIgnoreCase(driver.getAccountStatus())) {
                continue;
            }
            com.umdelivery.core.ds.MyHashMap<String, Object> entry = new com.umdelivery.core.ds.MyHashMap<>();
            entry.put("name", driver.getName());

            // Real delivery count
            long deliveredCount = orderRepository.countByAssignedDriverAndStatus(driver, "delivered");
            entry.put("deliveries", (int) deliveredCount);

            // Real rating from database (ratings from senders)
            Double avgRating = ratingRepository.getAverageRatingForDriver(driver.getId());
            if (avgRating != null) {
                entry.put("rating", Math.round(avgRating * 10) / 10.0);
            } else {
                // Default rating if no ratings yet
                entry.put("rating", 4.2);
            }

            entry.put("status", driver.getStatus());
            performanceData.add(entry);
        }

        List<java.util.Map<String, Object>> result = new ArrayList<>();
        for (com.umdelivery.core.ds.MyHashMap<String, Object> myMap : performanceData) {
            java.util.Map<String, Object> javaMap = new java.util.HashMap<>();
            for (com.umdelivery.core.ds.MyHashMap.Entry<String, Object> e : myMap.entrySet()) {
                javaMap.put(e.getKey(), e.getValue());
            }
            result.add(javaMap);
        }
        return result;
    }

    public java.util.Map<String, Object> getSummaryStats() {
        com.umdelivery.core.ds.MyHashMap<String, Object> stats = new com.umdelivery.core.ds.MyHashMap<>();

        // Order counts
        com.umdelivery.core.ds.MyHashMap<String, Object> orderStats = new com.umdelivery.core.ds.MyHashMap<>();

        // Manual access to repository required standard longs
        long totalOrders = orderRepository.count();
        orderStats.put("total", totalOrders);
        orderStats.put("pending", orderRepository.countByStatus("pending"));
        orderStats.put("urgentPending", orderRepository.countByPriorityAndStatus(1, "pending"));
        orderStats.put("assigned", orderRepository.countByStatus("assigned"));
        orderStats.put("delivering", orderRepository.countByStatus("delivering"));
        orderStats.put("delivered", orderRepository.countByStatus("delivered"));
        orderStats.put("cancelled", orderRepository.countByStatus("cancelled"));

        stats.put("orders", convertMyMapToJavaMap(orderStats)); // Recursive? No just nesting map

        // Drivers - Update for specific fleet status component
        com.umdelivery.core.ds.MyHashMap<String, Object> driverStats = new com.umdelivery.core.ds.MyHashMap<>();
        driverStats.put("total", driverRepository.count());
        long active = driverRepository.countByStatus("available") + driverRepository.countByStatus("delivering");
        driverStats.put("active", active);

        // Explicit states for Fleet Status Component (Screenshot 3)
        // Ensure "offline" is counted
        driverStats.put("available", driverRepository.countByStatus("available"));
        driverStats.put("delivering", driverRepository.countByStatus("delivering"));
        driverStats.put("offline", driverRepository.countByStatus("offline"));

        driverStats.put("pending", driverRepository.countByAccountStatus("pending"));

        stats.put("drivers", convertMyMapToJavaMap(driverStats));

        stats.put("locations", locationRepository.count());

        return convertMyMapToJavaMap(stats);
    }

    // Helper to bridge Custom DS to Java Collections for simple JSON output
    private java.util.Map<String, Object> convertMyMapToJavaMap(
            com.umdelivery.core.ds.MyHashMap<String, Object> myMap) {
        java.util.Map<String, Object> javaMap = new java.util.HashMap<>();
        for (com.umdelivery.core.ds.MyHashMap.Entry<String, Object> e : myMap.entrySet()) {
            javaMap.put(e.getKey(), e.getValue());
        }
        return javaMap;
    }

    public PersistenceService(
            LocationRepository locationRepository,
            RouteRepository routeRepository,
            DriverRepository driverRepository,
            OrderRepository orderRepository,
            DispatchEventRepository dispatchEventRepository,
            RatingRepository ratingRepository,
            ObjectMapper objectMapper) {
        this.locationRepository = locationRepository;
        this.routeRepository = routeRepository;
        this.driverRepository = driverRepository;
        this.orderRepository = orderRepository;
        this.dispatchEventRepository = dispatchEventRepository;
        this.ratingRepository = ratingRepository;
        this.objectMapper = objectMapper;
    }

    /**
     * Build CampusGraph from database.
     */
    public CampusGraph buildGraphFromDb() {
        CampusGraph graph = new CampusGraph();

        for (LocationEntity loc : locationRepository.findAll()) {
            graph.addLocation(loc.getCode());
        }

        for (RouteEntity route : routeRepository.findAllWithLocations()) {
            graph.addRoute(
                    route.getFromLocation().getCode(),
                    route.getToLocation().getCode(),
                    route.getDistanceM());
        }

        return graph;
    }

    /**
     * Build OrderStore from database.
     */
    public OrderStore buildOrderStoreFromDb() {
        OrderStore store = new OrderStore();

        for (OrderEntity entity : orderRepository.findAllWithRelations()) {
            DeliveryOrder order = entityToOrder(entity);
            store.addOrder(order);
        }

        return store;
    }

    /**
     * Build DriverStore from database.
     */
    public DriverStore buildDriverStoreFromDb() {
        DriverStore store = new DriverStore();

        for (DriverEntity entity : driverRepository.findAllWithLocation()) {
            // Only include ACTIVE drivers in the in-memory dispatch store
            if ("active".equalsIgnoreCase(entity.getAccountStatus())) {
                Driver driver = entityToDriver(entity);
                store.addDriver(driver);
            }
        }

        return store;
    }

    /**
     * Build a complete DispatchService from database state.
     */
    public DispatchService buildDispatchServiceFromDb() {
        CampusGraph graph = buildGraphFromDb();
        OrderStore orderStore = buildOrderStoreFromDb();
        DriverStore driverStore = buildDriverStoreFromDb();

        return new DispatchService(orderStore, driverStore, graph);
    }

    /**
     * Assign order using core logic, then persist results.
     */
    @Transactional
    public PathResult assignOrder(UUID orderId, Object driverIdentifier) {
        OrderEntity orderEntity = orderRepository.findById(orderId)
                .orElseThrow(() -> new IllegalArgumentException("Order not found: " + orderId));

        DriverEntity driverEntity;
        if (driverIdentifier instanceof java.util.UUID) {
            driverEntity = driverRepository.findById((java.util.UUID) driverIdentifier)
                    .orElseThrow(() -> new IllegalArgumentException("Driver not found"));
        } else {
            String idStr = driverIdentifier.toString();
            try {
                // Try to parse as UUID first
                java.util.UUID id = java.util.UUID.fromString(idStr);
                driverEntity = driverRepository.findById(id)
                        .orElseGet(() -> driverRepository.findByDriverCode(idStr)
                                .orElseThrow(() -> new IllegalArgumentException("Driver not found")));
            } catch (IllegalArgumentException e) {
                // Not a UUID, look up by driver code
                driverEntity = driverRepository.findByDriverCode(idStr)
                        .orElseThrow(() -> new IllegalArgumentException("Driver not found with code: " + idStr));
            }
        }

        if (!"active".equalsIgnoreCase(driverEntity.getAccountStatus())) {
            throw new IllegalStateException("Driver account is not active: " + driverEntity.getAccountStatus());
        }

        if (!"pending".equals(orderEntity.getStatus())) {
            throw new IllegalStateException("Order is not pending");
        }
        // Basic check, though capacity logic might allow multiple assignments in future
        if (!"available".equals(driverEntity.getStatus())) {
            // For now, simple strict check.
            // In future (Phase 3+), we might allow BUSY drivers to queue if they have
            // capacity.
            // throw new IllegalStateException("Driver is not available");
        }

        CampusGraph graph = buildGraphFromDb();
        DijkstraShortestPath dijkstra = new DijkstraShortestPath();

        String driverLocationCode = driverEntity.getCurrentLocation() != null
                ? driverEntity.getCurrentLocation().getCode()
                : orderEntity.getPickupLocation().getCode();

        // Custom list for waypoints
        com.umdelivery.core.ds.MyLinkedList<String> waypoints = new com.umdelivery.core.ds.MyLinkedList<>();
        waypoints.addLast(driverLocationCode);
        waypoints.addLast(orderEntity.getPickupLocation().getCode());
        waypoints.addLast(orderEntity.getDeliveryLocation().getCode());

        PathResult pathResult = dijkstra.findPathThroughWaypoints(graph, waypoints);

        if (!pathResult.isReachable()) {
            // RELAXED VALIDATION: Instead of blocking, we warn and assume a direct route.
            // This ensures drivers can still accept orders even if map data is imperfect.
            System.err.println("WARNING: No graph path found for order " + orderId + ". Using fallback distance.");

            // Create a synthetic path result
            com.umdelivery.core.ds.MyLinkedList<String> directPath = new com.umdelivery.core.ds.MyLinkedList<>();
            directPath.addLast(driverLocationCode);
            if (!driverLocationCode.equals(orderEntity.getPickupLocation().getCode())) {
                directPath.addLast(orderEntity.getPickupLocation().getCode());
            }
            directPath.addLast(orderEntity.getDeliveryLocation().getCode());

            // Fallback distance: 1000m (int)
            pathResult = new PathResult(directPath, 1000);
        }

        orderEntity.setStatus("assigned");
        orderEntity.setAssignedDriver(driverEntity);
        orderRepository.save(orderEntity);

        driverEntity.setStatus("delivering");
        driverEntity.setCurrentLoad(driverEntity.getCurrentLoad() + 1); // Increment load
        driverRepository.save(driverEntity);

        DispatchEventEntity event = new DispatchEventEntity();
        event.setOrder(orderEntity);
        event.setDriver(driverEntity);
        event.setEventType("assigned");
        event.setTotalDistanceM(pathResult.getTotalDistance());
        try {
            // Convert path to standard list ONLY for JSON serialization
            List<String> pathList = new ArrayList<>();
            for (String s : pathResult.getPath()) {
                pathList.add(s);
            }
            event.setPathJson(objectMapper.writeValueAsString(pathList));
        } catch (JsonProcessingException e) {
            event.setPathJson("[]");
        }
        dispatchEventRepository.save(event);

        return pathResult;
    }

    public PathResult calculatePath(OrderEntity order) {
        CampusGraph graph = buildGraphFromDb();
        DijkstraShortestPath dijkstra = new DijkstraShortestPath();

        String start = order.getPickupLocation().getCode();
        String end = order.getDeliveryLocation().getCode();

        // If assigned, we might want to include driver pos? For now just show route
        // from pickup to delivery
        // or current driver pos to delivery if picked up.
        if ("picked_up".equals(order.getStatus()) && order.getAssignedDriver() != null
                && order.getAssignedDriver().getCurrentLocation() != null) {
            start = order.getAssignedDriver().getCurrentLocation().getCode();
        }

        return dijkstra.findShortestPath(graph, start, end);
    }

    public List<String> getPathForOrder(OrderEntity order) {
        PathResult result = calculatePath(order);

        List<String> path = new ArrayList<>();
        if (result.getPath() != null) {
            for (String s : result.getPath()) {
                path.add(s);
            }
        }
        return path;
    }

    @Transactional
    public void completeOrder(UUID orderId) {
        OrderEntity orderEntity = orderRepository.findById(orderId)
                .orElseThrow(() -> new IllegalArgumentException("Order not found: " + orderId));

        if (!"assigned".equals(orderEntity.getStatus()) && !"delivering".equals(orderEntity.getStatus())) {
            throw new IllegalStateException("Order cannot be completed");
        }

        DriverEntity driverEntity = orderEntity.getAssignedDriver();
        if (driverEntity != null) {
            driverEntity.setCurrentLocation(orderEntity.getDeliveryLocation());
            // Only set to available if load drops to 0? Or just set available logic in
            // AutoDispatch?
            // For simple logic now:
            if (driverEntity.getCurrentLoad() > 0) {
                driverEntity.setCurrentLoad(driverEntity.getCurrentLoad() - 1);
            }

            // If load is 0, they are definitely available.
            // If they have capacity, they are "available" for simplified status, or we
            // might need "partially_busy"
            // Keeping simple: if load == 0 -> available.
            if (driverEntity.getCurrentLoad() == 0) {
                driverEntity.setStatus("available");
            }
            // else stay "delivering" or "busy"?

            driverRepository.save(driverEntity);

            DispatchEventEntity event = new DispatchEventEntity();
            event.setOrder(orderEntity);
            event.setDriver(driverEntity);
            event.setEventType("completed");
            dispatchEventRepository.save(event);
        }

        orderEntity.setStatus("delivered");
        orderRepository.save(orderEntity);
    }

    @Transactional
    public void cancelOrder(UUID orderId) {
        OrderEntity orderEntity = orderRepository.findById(orderId)
                .orElseThrow(() -> new IllegalArgumentException("Order not found: " + orderId));

        if ("delivered".equals(orderEntity.getStatus())) {
            throw new IllegalStateException("Cannot cancel delivered order");
        }

        DriverEntity driverEntity = orderEntity.getAssignedDriver();
        if (driverEntity != null) {
            // Revert load
            if (driverEntity.getCurrentLoad() > 0) {
                driverEntity.setCurrentLoad(driverEntity.getCurrentLoad() - 1);
            }
            if (driverEntity.getCurrentLoad() == 0) {
                driverEntity.setStatus("available");
            }
            driverRepository.save(driverEntity);

            DispatchEventEntity event = new DispatchEventEntity();
            event.setOrder(orderEntity);
            event.setDriver(driverEntity);
            event.setEventType("cancelled");
            dispatchEventRepository.save(event);
        }

        orderEntity.setStatus("cancelled");
        orderEntity.setAssignedDriver(null);
        orderRepository.save(orderEntity);
    }

    @Transactional
    public void saveOrder(OrderEntity order) {
        orderRepository.save(order);
    }

    private DeliveryOrder entityToOrder(OrderEntity entity) {
        DeliveryOrder order = new DeliveryOrder(
                entity.getOrderCode(),
                entity.getStudentName(),
                entity.getPickupLocation().getCode(),
                entity.getDeliveryLocation().getCode(),
                entity.getOrderTime() != null ? entity.getOrderTime() : 0L,
                entity.getPriority());
        order.setStatus(mapStatus(entity.getStatus()));
        if (entity.getAssignedDriver() != null) {
            order.setAssignedDriverId(entity.getAssignedDriver().getDriverCode());
        }
        return order;
    }

    private Driver entityToDriver(DriverEntity entity) {
        double lat = 0.0;
        double lon = 0.0;
        if (entity.getCurrentLocation() != null) {
            lat = entity.getCurrentLocation().getLatitude() != null ? entity.getCurrentLocation().getLatitude() : 0.0;
            lon = entity.getCurrentLocation().getLongitude() != null ? entity.getCurrentLocation().getLongitude() : 0.0;
        }

        Driver driver = new Driver(entity.getDriverCode(), entity.getName(), lat, lon);
        if (entity.getId() != null) {
            driver.setPersistenceId(entity.getId().toString());
        }
        if (entity.getCurrentLocation() != null) {
            driver.setCurrentLocationNode(entity.getCurrentLocation().getCode());
        }

        driver.setVehicleType(entity.getVehicleType());
        driver.setMaxCapacity(entity.getMaxCapacity());
        driver.setCurrentLoad(entity.getCurrentLoad());

        // Map string status to enum
        String s = entity.getStatus();
        if ("available".equalsIgnoreCase(s))
            driver.setStatus(DriverStatus.AVAILABLE);
        else if ("delivering".equalsIgnoreCase(s) || "busy".equalsIgnoreCase(s))
            driver.setStatus(DriverStatus.BUSY);
        else
            driver.setStatus(DriverStatus.OFFLINE);

        return driver;
    }

    private OrderStatus mapStatus(String status) {
        // Switch compliant with Java 17
        switch (status) {
            case "pending":
                return OrderStatus.PENDING;
            case "assigned":
                return OrderStatus.ASSIGNED;
            case "delivering":
                return OrderStatus.DELIVERING;
            case "delivered":
                return OrderStatus.DELIVERED;
            case "cancelled":
                return OrderStatus.CANCELLED;
            default:
                return OrderStatus.PENDING;
        }
    }
}
