package com.umdelivery.core.service;

import com.umdelivery.core.graph.*;
import com.umdelivery.core.model.*;
import com.umdelivery.core.store.*;
import com.umdelivery.core.ds.MyLinkedList;
import com.umdelivery.core.ds.MyIterator;

/**
 * Service for dispatching orders to drivers.
 * Coordinates between OrderStore, DriverStore, and CampusGraph.
 */
public class DispatchService {
    private final OrderStore orderStore;
    private final DriverStore driverStore;
    private final CampusGraph graph;
    private final DijkstraShortestPath dijkstra;
    private final RouteOptimizer routeOptimizer;

    public DispatchService(OrderStore orderStore, DriverStore driverStore, CampusGraph graph) {
        this.orderStore = orderStore;
        this.driverStore = driverStore;
        this.graph = graph;
        this.dijkstra = new DijkstraShortestPath();
        this.routeOptimizer = new RouteOptimizer(graph);
    }

    /**
     * Assign an order to a driver.
     */
    public PathResult assignOrder(String orderId, String driverId) {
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

        // Validate driver
        Driver driver = driverStore.getDriverById(driverId);
        if (driver == null) {
            System.out.println("Error: Driver " + driverId + " not found.");
            return null;
        }
        if (driver.getStatus() != DriverStatus.AVAILABLE) {
            System.out.println("Error: Driver " + driverId + " is not available (current: " + driver.getStatus() + ")");
            return null;
        }

        // Compute shortest path: driver location -> pickup -> delivery
        String driverLoc = driver.getCurrentLocationNode();
        if (driverLoc == null) {
            // Fallback or error if location node is unknown
            System.out.println("Error: Driver " + driverId + " location unknown.");
            return null;
        }

        MyLinkedList<String> waypoints = new MyLinkedList<>();
        waypoints.addLast(driverLoc);
        waypoints.addLast(order.getPickupLocation());
        waypoints.addLast(order.getDeliveryLocation());

        PathResult pathResult = dijkstra.findPathThroughWaypoints(graph, waypoints);

        if (!pathResult.isReachable()) {
            System.out.println("Error: No valid path found for the delivery route.");
            return null;
        }

        // Update order status
        order.setAssignedDriverId(driverId);
        order.setStatus(OrderStatus.ASSIGNED);

        // Update driver status
        driver.setStatus(DriverStatus.BUSY);
        driver.setCurrentLoad(driver.getCurrentLoad() + 1);
        // ... (Path calculation would be here if extended)

        System.out.println("\n=== Order Assigned Successfully ===");
        System.out.println("Order: " + orderId + " assigned to Driver: " + driverId);
        System.out.println("Route: " + pathResult);

        return pathResult;
    }

    /**
     * Complete an order delivery.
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

        String driverId = order.getAssignedDriverId();
        if (driverId != null) {
            Driver driver = driverStore.getDriverById(driverId);
            if (driver != null) {
                // Update driver location to delivery location
                driver.setCurrentLocationNode(order.getDeliveryLocation());
                if (driver.getCurrentLoad() > 0)
                    driver.setCurrentLoad(driver.getCurrentLoad() - 1);

                if (driver.getCurrentLoad() == 0)
                    driver.setStatus(DriverStatus.AVAILABLE);
            }
        }

        order.setStatus(OrderStatus.DELIVERED);
        System.out.println("Order " + orderId + " marked as DELIVERED.");
        return true;
    }

    /**
     * Cancel an order.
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

        // If order was assigned, free up the driver
        String driverId = order.getAssignedDriverId();
        if (driverId != null) {
            Driver driver = driverStore.getDriverById(driverId);
            if (driver != null) {
                if (driver.getCurrentLoad() > 0)
                    driver.setCurrentLoad(driver.getCurrentLoad() - 1);

                if (driver.getCurrentLoad() == 0)
                    driver.setStatus(DriverStatus.AVAILABLE);
            }
            order.setAssignedDriverId(null);
        }

        order.setStatus(OrderStatus.CANCELLED);
        System.out.println("Order " + orderId + " has been cancelled.");
        return true;
    }

    public DeliveryOrder getNextPendingOrder() {
        return orderStore.getNextPendingOrder();
    }

    public PathResult calculatePath(String from, String to) {
        return dijkstra.findShortestPath(graph, from, to);
    }

    /**
     * Find the best AVAILABLE driver for an order based on distance to pickup.
     * Cost function: Shortest graph path from Driver Location -> Pickup Location.
     */
    public Driver findBestDriverForOrder(DeliveryOrder order) {
        if (order == null)
            return null;

        MyLinkedList<Driver> availableDrivers = driverStore.getAvailableDrivers();
        Driver bestDriver = null;
        int minDistance = Integer.MAX_VALUE;

        MyIterator<Driver> it = availableDrivers.iterator();
        while (it.hasNext()) {
            Driver driver = it.next();
            // Find distance from Driver -> Pickup
            String loc = driver.getCurrentLocationNode();
            if (loc == null)
                continue;

            PathResult path = dijkstra.findShortestPath(graph, loc, order.getPickupLocation());

            if (path.isReachable()) {
                if (path.getTotalDistance() < minDistance) {
                    minDistance = path.getTotalDistance();
                    bestDriver = driver;
                }
            }
        }
        return bestDriver;
    }

    public OrderStore getOrderStore() {
        return orderStore;
    }

    public DriverStore getDriverStore() {
        return driverStore;
    }

    public CampusGraph getGraph() {
        return graph;
    }

    /**
     * Optimizes route for a driver with multiple orders.
     */
    public MyLinkedList<String> optimizeDriverRoute(String driverLoc, MyLinkedList<DeliveryOrder> orders) {
        return routeOptimizer.optimizeRoute(driverLoc, orders);
    }
}
