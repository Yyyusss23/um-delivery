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
import com.umdelivery.core.graph.PathResult;
import com.umdelivery.api.service.GraphRoutingService;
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

    private static final org.slf4j.Logger log = org.slf4j.LoggerFactory.getLogger(OrderAssignmentService.class);

    private final OrderRepository orderRepository;
    private final DriverRepository driverRepository;
    private final DispatchEventRepository dispatchEventRepository;
    private final LocationRepository locationRepository;
    private final GraphRoutingService graphRoutingService;
    private final ObjectMapper objectMapper;

    public OrderAssignmentService(OrderRepository orderRepository,
            DriverRepository driverRepository,
            DispatchEventRepository dispatchEventRepository,
            LocationRepository locationRepository,
            GraphRoutingService graphRoutingService,
            ObjectMapper objectMapper) {
        this.orderRepository = orderRepository;
        this.driverRepository = driverRepository;
        this.dispatchEventRepository = dispatchEventRepository;
        this.locationRepository = locationRepository;
        this.graphRoutingService = graphRoutingService;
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

        // Null Safety for locations
        if (order.getPickupLocation() == null || order.getPickupLocation().getCode() == null ||
                order.getDeliveryLocation() == null || order.getDeliveryLocation().getCode() == null) {
            throw new IllegalStateException("Order locations are missing or invalid");
        }

        DriverEntity driver = driverRepository.findById(driverId)
                .orElseThrow(() -> new IllegalArgumentException("Driver not found"));

        if (!"active".equalsIgnoreCase(driver.getAccountStatus())) {
            throw new IllegalStateException("Driver account is not active");
        }

        // Gate 1: Max 3 active orders
        int activeOrders = orderRepository.countActiveByDriverId(driverId);
        if (activeOrders >= 3) {
            throw new com.umdelivery.api.exception.DispatchBlockedException(
                    "Driver has reached maximum active orders (3)", "MAX_ACTIVE_ORDERS", activeOrders, 3);
        }

        // Gate 2: Capacity Check (Strict)
        int currentLoad = driver.getCurrentLoad() == null ? 0 : driver.getCurrentLoad();
        int maxCapacity = driver.getMaxCapacity() == null ? 1 : driver.getMaxCapacity();

        if (currentLoad >= maxCapacity) {
            throw new com.umdelivery.api.exception.DispatchBlockedException(
                    "Driver has reached maximum capacity", "MAX_CAPACITY", currentLoad, maxCapacity);
        }

        // 2. Perform Logic (Route Calc)
        // Delegate to GraphRoutingService (reusing properly cached graph)
        String driverLocationCode = driver.getCurrentLocation() != null && driver.getCurrentLocation().getCode() != null
                ? driver.getCurrentLocation().getCode()
                : order.getPickupLocation().getCode();

        com.umdelivery.core.ds.MyLinkedList<String> waypoints = new com.umdelivery.core.ds.MyLinkedList<>();
        waypoints.addLast(driverLocationCode);
        waypoints.addLast(order.getPickupLocation().getCode());
        waypoints.addLast(order.getDeliveryLocation().getCode());

        PathResult pathResult = graphRoutingService.findPathThroughWaypoints(waypoints);

        if (!pathResult.isReachable()) {
            log.warn("Dispatch failed: No route found for order {} from {} via {}",
                    orderId, driverLocationCode, order.getPickupLocation().getCode());
            throw new IllegalStateException("No valid route found for assignment");
        }

        // 3. Update State (Atomic)
        order.setStatus("assigned");
        order.setAssignedDriver(driver);

        // This save will trigger Optimistic Lock Check (@Version)
        orderRepository.save(order);

        driver.setStatus("delivering");
        driver.setCurrentLoad(currentLoad + 1); // Use local var to ensure null safety
        driverRepository.save(driver);

        // 4. Record Event
        DispatchEventEntity event = new DispatchEventEntity();
        event.setOrder(order);
        event.setDriver(driver);
        event.setEventType("assigned");
        event.setTotalDistanceM(pathResult.getTotalDistance());
        try {
            List<String> pathList = new ArrayList<>();
            com.umdelivery.core.ds.MyIterator<String> pathIt = pathResult.getPath().iterator();
            while (pathIt.hasNext()) {
                pathList.add(pathIt.next());
            }
            event.setPathJson(objectMapper.writeValueAsString(pathList));
        } catch (JsonProcessingException e) {
            event.setPathJson("[]");
        }
        dispatchEventRepository.save(event);

        return pathResult;
    }
}
