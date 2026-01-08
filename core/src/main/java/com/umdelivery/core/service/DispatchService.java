package com.umdelivery.core.service;

import com.umdelivery.core.graph.*;
import com.umdelivery.core.model.*;
import com.umdelivery.core.store.*;
import java.util.*;

/**
 * Service for dispatching orders to riders.
 * Coordinates between OrderStore, RiderStore, and CampusGraph.
 */
public class DispatchService {
    private final OrderStore orderStore;
    private final RiderStore riderStore;
    private final CampusGraph graph;
    private final DijkstraShortestPath dijkstra;

    public DispatchService(OrderStore orderStore, RiderStore riderStore, CampusGraph graph) {
        this.orderStore = orderStore;
        this.riderStore = riderStore;
        this.graph = graph;
        this.dijkstra = new DijkstraShortestPath();
    }

    /**
     * Assign an order to a rider.
     * Computes the shortest path: rider.currentLocation -> pickup -> delivery
     * 
     * @param orderId Order to assign
     * @param riderId Rider to assign to
     * @return PathResult for the complete journey, or null if assignment fails
     */
    public PathResult assignOrder(String orderId, String riderId) {
        // Validate order
        DeliveryOrder order = orderStore.getOrderById(orderId);
        if (order == null) {
            System.out.println("Error: Order " + orderId + " not found.");
            return null;
        }
        if (order.getStatus() != OrderStatus.PENDING) {
            System.out.println("Error: Order " + orderId + " is not pending (current: " + order.getStatus() + ")");
            return null;
        }

        // Validate rider
        Rider rider = riderStore.getRiderById(riderId);
        if (rider == null) {
            System.out.println("Error: Rider " + riderId + " not found.");
            return null;
        }
        if (rider.getStatus() != RiderStatus.AVAILABLE) {
            System.out.println("Error: Rider " + riderId + " is not available (current: " + rider.getStatus() + ")");
            return null;
        }

        // Compute shortest path: rider location -> pickup -> delivery
        List<String> waypoints = Arrays.asList(
                rider.getCurrentLocation(),
                order.getPickupLocation(),
                order.getDeliveryLocation());
        PathResult pathResult = dijkstra.findPathThroughWaypoints(graph, waypoints);

        if (!pathResult.isReachable()) {
            System.out.println("Error: No valid path found for the delivery route.");
            return null;
        }

        // Update order status
        order.setStatus(OrderStatus.ASSIGNED);
        order.setAssignedRiderId(riderId);

        // Update rider status
        rider.setStatus(RiderStatus.DELIVERING);

        System.out.println("\n=== Order Assigned Successfully ===");
        System.out.println("Order: " + orderId + " assigned to Rider: " + riderId);
        System.out.println("Route: " + pathResult);

        return pathResult;
    }

    /**
     * Complete an order delivery.
     * Updates order status to DELIVERED and rider to AVAILABLE.
     * Updates rider's current location to the delivery location.
     */
    public boolean completeOrder(String orderId) {
        DeliveryOrder order = orderStore.getOrderById(orderId);
        if (order == null) {
            System.out.println("Error: Order " + orderId + " not found.");
            return false;
        }
        if (order.getStatus() != OrderStatus.ASSIGNED && order.getStatus() != OrderStatus.DELIVERING) {
            System.out.println("Error: Order " + orderId + " cannot be completed (current: " + order.getStatus() + ")");
            return false;
        }

        String riderId = order.getAssignedRiderId();
        if (riderId != null) {
            Rider rider = riderStore.getRiderById(riderId);
            if (rider != null) {
                // Update rider location to delivery location
                rider.setCurrentLocation(order.getDeliveryLocation());
                rider.setStatus(RiderStatus.AVAILABLE);
            }
        }

        order.setStatus(OrderStatus.DELIVERED);
        System.out.println("Order " + orderId + " marked as DELIVERED.");
        return true;
    }

    /**
     * Cancel an order.
     * If the order was assigned, make the rider available again.
     */
    public boolean cancelOrder(String orderId) {
        DeliveryOrder order = orderStore.getOrderById(orderId);
        if (order == null) {
            System.out.println("Error: Order " + orderId + " not found.");
            return false;
        }
        if (order.getStatus() == OrderStatus.DELIVERED) {
            System.out.println("Error: Cannot cancel a delivered order.");
            return false;
        }
        if (order.getStatus() == OrderStatus.CANCELLED) {
            System.out.println("Error: Order is already cancelled.");
            return false;
        }

        // If order was assigned, free up the rider
        String riderId = order.getAssignedRiderId();
        if (riderId != null) {
            Rider rider = riderStore.getRiderById(riderId);
            if (rider != null) {
                rider.setStatus(RiderStatus.AVAILABLE);
            }
            order.setAssignedRiderId(null);
        }

        order.setStatus(OrderStatus.CANCELLED);
        System.out.println("Order " + orderId + " has been cancelled.");
        return true;
    }

    /**
     * Get the next pending order (highest priority).
     */
    public DeliveryOrder getNextPendingOrder() {
        return orderStore.getNextPendingOrder();
    }

    /**
     * Calculate path between two locations.
     */
    public PathResult calculatePath(String from, String to) {
        return dijkstra.findShortestPath(graph, from, to);
    }

    // Expose stores and graph for direct access
    public OrderStore getOrderStore() {
        return orderStore;
    }

    public RiderStore getRiderStore() {
        return riderStore;
    }

    public CampusGraph getGraph() {
        return graph;
    }
}
