package com.umdelivery.api.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.umdelivery.api.entity.*;
import com.umdelivery.api.repository.*;
import com.umdelivery.core.graph.*;
import com.umdelivery.core.model.*;
import com.umdelivery.core.service.DispatchService;
import com.umdelivery.core.store.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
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

    private static final Logger log = LoggerFactory.getLogger(PersistenceService.class);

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

        CampusGraph graph = buildGraphFromDb();
        DijkstraShortestPath dijkstra = new DijkstraShortestPath();

        String riderLocation = riderEntity.getCurrentLocation() != null
                ? riderEntity.getCurrentLocation().getCode()
                : orderEntity.getPickupLocation().getCode();

        // Custom list for waypoints
        com.umdelivery.core.ds.MyLinkedList<String> waypoints = new com.umdelivery.core.ds.MyLinkedList<>();
        waypoints.addLast(riderLocation);
        waypoints.addLast(orderEntity.getPickupLocation().getCode());
        waypoints.addLast(orderEntity.getDeliveryLocation().getCode());

        PathResult pathResult = dijkstra.findPathThroughWaypoints(graph, waypoints);

        if (!pathResult.isReachable()) {
            throw new IllegalStateException("No valid path found for delivery");
        }

        orderEntity.setStatus("assigned");
        orderEntity.setAssignedRider(riderEntity);
        orderRepository.save(orderEntity);

        riderEntity.setStatus("delivering");
        riderRepository.save(riderEntity);

        DispatchEventEntity event = new DispatchEventEntity();
        event.setOrder(orderEntity);
        event.setRider(riderEntity);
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

    @Transactional
    public void completeOrder(UUID orderId) {
        OrderEntity orderEntity = orderRepository.findById(orderId)
                .orElseThrow(() -> new IllegalArgumentException("Order not found: " + orderId));

        if (!"assigned".equals(orderEntity.getStatus()) && !"delivering".equals(orderEntity.getStatus())) {
            throw new IllegalStateException("Order cannot be completed");
        }

        RiderEntity riderEntity = orderEntity.getAssignedRider();
        if (riderEntity != null) {
            riderEntity.setCurrentLocation(orderEntity.getDeliveryLocation());
            riderEntity.setStatus("available");
            riderRepository.save(riderEntity);

            DispatchEventEntity event = new DispatchEventEntity();
            event.setOrder(orderEntity);
            event.setRider(riderEntity);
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

        RiderEntity riderEntity = orderEntity.getAssignedRider();
        if (riderEntity != null) {
            riderEntity.setStatus("available");
            riderRepository.save(riderEntity);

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
