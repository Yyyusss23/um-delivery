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

import java.util.*;

/**
 * Service that bridges database persistence with core logic.
 * 
 * Pattern: Load DB → Build Core → Execute Core Logic → Persist Results
 * 
 * This keeps all DS/algorithm logic in core module while API handles
 * persistence.
 */
@Service
public class PersistenceService {

    private final LocationRepository locationRepository;
    private final RouteRepository routeRepository;
    private final RiderRepository riderRepository;
    private final OrderRepository orderRepository;
    private final DispatchEventRepository dispatchEventRepository;
    private final ObjectMapper objectMapper;

    public PersistenceService(
            LocationRepository locationRepository,
            RouteRepository routeRepository,
            RiderRepository riderRepository,
            OrderRepository orderRepository,
            DispatchEventRepository dispatchEventRepository,
            ObjectMapper objectMapper) {
        this.locationRepository = locationRepository;
        this.routeRepository = routeRepository;
        this.riderRepository = riderRepository;
        this.orderRepository = orderRepository;
        this.dispatchEventRepository = dispatchEventRepository;
        this.objectMapper = objectMapper;
    }

    /**
     * Build CampusGraph from database.
     * Loads all locations and routes into core's graph structure.
     */
    public CampusGraph buildGraphFromDb() {
        CampusGraph graph = new CampusGraph();

        // Add all locations
        for (LocationEntity loc : locationRepository.findAll()) {
            graph.addLocation(loc.getCode());
        }

        // Add all routes (undirected edges)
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
     * Loads all orders into core's data structures (HashMap + PQ + LinkedList).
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
     * Build RiderStore from database.
     */
    public RiderStore buildRiderStoreFromDb() {
        RiderStore store = new RiderStore();

        for (RiderEntity entity : riderRepository.findAllWithLocation()) {
            Rider rider = entityToRider(entity);
            store.addRider(rider);
        }

        return store;
    }

    /**
     * Build a complete DispatchService from database state.
     */
    public DispatchService buildDispatchServiceFromDb() {
        CampusGraph graph = buildGraphFromDb();
        OrderStore orderStore = buildOrderStoreFromDb();
        RiderStore riderStore = buildRiderStoreFromDb();

        return new DispatchService(orderStore, riderStore, graph);
    }

    /**
     * Assign order using core logic, then persist results.
     */
    @Transactional
    public PathResult assignOrder(UUID orderId, UUID riderId) {
        // Load order and rider entities
        OrderEntity orderEntity = orderRepository.findById(orderId)
                .orElseThrow(() -> new IllegalArgumentException("Order not found: " + orderId));
        RiderEntity riderEntity = riderRepository.findById(riderId)
                .orElseThrow(() -> new IllegalArgumentException("Rider not found: " + riderId));

        if (!"pending".equals(orderEntity.getStatus())) {
            throw new IllegalStateException("Order is not pending");
        }
        if (!"available".equals(riderEntity.getStatus())) {
            throw new IllegalStateException("Rider is not available");
        }

        // Build core structures and compute path using Dijkstra
        CampusGraph graph = buildGraphFromDb();
        DijkstraShortestPath dijkstra = new DijkstraShortestPath();

        String riderLocation = riderEntity.getCurrentLocation() != null
                ? riderEntity.getCurrentLocation().getCode()
                : orderEntity.getPickupLocation().getCode();

        List<String> waypoints = Arrays.asList(
                riderLocation,
                orderEntity.getPickupLocation().getCode(),
                orderEntity.getDeliveryLocation().getCode());

        PathResult pathResult = dijkstra.findPathThroughWaypoints(graph, waypoints);

        if (!pathResult.isReachable()) {
            throw new IllegalStateException("No valid path found for delivery");
        }

        // Update order status
        orderEntity.setStatus("assigned");
        orderEntity.setAssignedRider(riderEntity);
        orderRepository.save(orderEntity);

        // Update rider status
        riderEntity.setStatus("delivering");
        riderRepository.save(riderEntity);

        // Log dispatch event
        DispatchEventEntity event = new DispatchEventEntity();
        event.setOrder(orderEntity);
        event.setRider(riderEntity);
        event.setEventType("assigned");
        event.setTotalDistanceM(pathResult.getTotalDistance());
        try {
            event.setPathJson(objectMapper.writeValueAsString(pathResult.getPath()));
        } catch (JsonProcessingException e) {
            event.setPathJson("[]");
        }
        dispatchEventRepository.save(event);

        return pathResult;
    }

    /**
     * Complete order, update rider location.
     */
    @Transactional
    public void completeOrder(UUID orderId) {
        OrderEntity orderEntity = orderRepository.findById(orderId)
                .orElseThrow(() -> new IllegalArgumentException("Order not found: " + orderId));

        if (!"assigned".equals(orderEntity.getStatus()) && !"delivering".equals(orderEntity.getStatus())) {
            throw new IllegalStateException("Order cannot be completed");
        }

        RiderEntity riderEntity = orderEntity.getAssignedRider();
        if (riderEntity != null) {
            // Update rider location to delivery location
            riderEntity.setCurrentLocation(orderEntity.getDeliveryLocation());
            riderEntity.setStatus("available");
            riderRepository.save(riderEntity);

            // Log event
            DispatchEventEntity event = new DispatchEventEntity();
            event.setOrder(orderEntity);
            event.setRider(riderEntity);
            event.setEventType("completed");
            dispatchEventRepository.save(event);
        }

        orderEntity.setStatus("delivered");
        orderRepository.save(orderEntity);
    }

    /**
     * Cancel order, free up rider if assigned.
     */
    @Transactional
    public void cancelOrder(UUID orderId) {
        OrderEntity orderEntity = orderRepository.findById(orderId)
                .orElseThrow(() -> new IllegalArgumentException("Order not found: " + orderId));

        if ("delivered".equals(orderEntity.getStatus())) {
            throw new IllegalStateException("Cannot cancel delivered order");
        }

        RiderEntity riderEntity = orderEntity.getAssignedRider();
        if (riderEntity != null) {
            riderEntity.setStatus("available");
            riderRepository.save(riderEntity);

            // Log event
            DispatchEventEntity event = new DispatchEventEntity();
            event.setOrder(orderEntity);
            event.setRider(riderEntity);
            event.setEventType("cancelled");
            dispatchEventRepository.save(event);
        }

        orderEntity.setStatus("cancelled");
        orderEntity.setAssignedRider(null);
        orderRepository.save(orderEntity);
    }

    // Entity-to-Core conversion helpers
    private DeliveryOrder entityToOrder(OrderEntity entity) {
        DeliveryOrder order = new DeliveryOrder(
                entity.getOrderCode(),
                entity.getStudentName(),
                entity.getPickupLocation().getCode(),
                entity.getDeliveryLocation().getCode(),
                entity.getOrderTime() != null ? entity.getOrderTime() : 0L,
                entity.getPriority());
        order.setStatus(mapStatus(entity.getStatus()));
        if (entity.getAssignedRider() != null) {
            order.setAssignedRiderId(entity.getAssignedRider().getRiderCode());
        }
        return order;
    }

    private Rider entityToRider(RiderEntity entity) {
        String location = entity.getCurrentLocation() != null
                ? entity.getCurrentLocation().getCode()
                : "Unknown";
        Rider rider = new Rider(entity.getRiderCode(), entity.getName(), location);
        rider.setStatus("available".equals(entity.getStatus())
                ? RiderStatus.AVAILABLE
                : RiderStatus.DELIVERING);
        return rider;
    }

    private OrderStatus mapStatus(String status) {
        return switch (status) {
            case "pending" -> OrderStatus.PENDING;
            case "assigned" -> OrderStatus.ASSIGNED;
            case "delivering" -> OrderStatus.DELIVERING;
            case "delivered" -> OrderStatus.DELIVERED;
            case "cancelled" -> OrderStatus.CANCELLED;
            default -> OrderStatus.PENDING;
        };
    }
}
