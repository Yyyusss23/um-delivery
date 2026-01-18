package com.umdelivery.api.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.umdelivery.api.entity.DispatchEventEntity;
import com.umdelivery.api.entity.DriverEntity;
import com.umdelivery.api.entity.OrderEntity;
import com.umdelivery.api.repository.DispatchEventRepository;
import com.umdelivery.api.repository.DriverRepository;
import com.umdelivery.api.repository.LocationRepository;
import com.umdelivery.api.repository.OrderRepository;
import com.umdelivery.core.graph.CampusGraph;
import com.umdelivery.core.graph.DijkstraShortestPath;
import com.umdelivery.core.graph.PathResult;
import org.springframework.orm.ObjectOptimisticLockingFailureException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

/**
 * Domain Service for Atomic Order Assignment.
 * Prevents Race Conditions using Optimistic Locking.
 */
@Service
public class OrderAssignmentService {

    private final OrderRepository orderRepository;
    private final DriverRepository driverRepository;
    private final DispatchEventRepository dispatchEventRepository;
    private final LocationRepository locationRepository;
    private final PersistenceService persistenceService; // For graph reuse
    private final ObjectMapper objectMapper;

    public OrderAssignmentService(OrderRepository orderRepository,
            DriverRepository driverRepository,
            DispatchEventRepository dispatchEventRepository,
            LocationRepository locationRepository,
            PersistenceService persistenceService,
            ObjectMapper objectMapper) {
        this.orderRepository = orderRepository;
        this.driverRepository = driverRepository;
        this.dispatchEventRepository = dispatchEventRepository;
        this.locationRepository = locationRepository;
        this.persistenceService = persistenceService;
        this.objectMapper = objectMapper;
    }

    /**
     * Assigns an order to a driver transactionally.
     * Throws Lock/State exceptions on conflict.
     */
    @Transactional
    public PathResult assignOrder(UUID orderId, UUID driverId) {
        OrderEntity order = orderRepository.findById(orderId)
                .orElseThrow(() -> new IllegalArgumentException("Order not found"));

        // 1. Validate State
        if (!"pending".equals(order.getStatus())) {
            throw new IllegalStateException("Order is no longer available (Status: " + order.getStatus() + ")");
        }
        if (order.getAssignedDriver() != null) {
            throw new IllegalStateException("Order is already assigned");
        }

        DriverEntity driver = driverRepository.findById(driverId)
                .orElseThrow(() -> new IllegalArgumentException("Driver not found"));

        if (!"active".equalsIgnoreCase(driver.getAccountStatus())) {
            throw new IllegalStateException("Driver account is not active");
        }

        // 2. Perform Logic (Route Calc)
        // Reuse PersistenceService graph helper to ensure consistent topology
        CampusGraph graph = persistenceService.buildGraphFromDb();
        DijkstraShortestPath dijkstra = new DijkstraShortestPath();

        String driverLocationCode = driver.getCurrentLocation() != null
                ? driver.getCurrentLocation().getCode()
                : order.getPickupLocation().getCode();

        com.umdelivery.core.ds.MyLinkedList<String> waypoints = new com.umdelivery.core.ds.MyLinkedList<>();
        waypoints.addLast(driverLocationCode);
        waypoints.addLast(order.getPickupLocation().getCode());
        waypoints.addLast(order.getDeliveryLocation().getCode());

        PathResult pathResult = dijkstra.findPathThroughWaypoints(graph, waypoints);

        if (!pathResult.isReachable()) {
            System.err.println("WARNING: No graph path found for order " + orderId + ". Using fallback.");
            // Fallback Logic
            com.umdelivery.core.ds.MyLinkedList<String> directPath = new com.umdelivery.core.ds.MyLinkedList<>();
            directPath.addLast(driverLocationCode);
            if (!driverLocationCode.equals(order.getPickupLocation().getCode())) {
                directPath.addLast(order.getPickupLocation().getCode());
            }
            directPath.addLast(order.getDeliveryLocation().getCode());
            pathResult = new PathResult(directPath, 1000); // 1km fallback
        }

        // 3. Update State (Atomic)
        order.setStatus("assigned");
        order.setAssignedDriver(driver);

        // This save will trigger Optimistic Lock Check (@Version)
        orderRepository.save(order);

        driver.setStatus("delivering");
        driver.setCurrentLoad(driver.getCurrentLoad() + 1);
        driverRepository.save(driver);

        // 4. Record Event
        DispatchEventEntity event = new DispatchEventEntity();
        event.setOrder(order);
        event.setDriver(driver);
        event.setEventType("assigned");
        event.setTotalDistanceM(pathResult.getTotalDistance());
        try {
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
}
