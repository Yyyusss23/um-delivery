package com.umdelivery.core.service;

import com.umdelivery.core.graph.CampusGraph;
import com.umdelivery.core.graph.DijkstraShortestPath;
import com.umdelivery.core.graph.PathResult;
import com.umdelivery.core.model.DeliveryOrder;
import com.umdelivery.core.ds.MyLinkedList;
import com.umdelivery.core.ds.MyHashMap; // If needed

/**
 * Service to optimize multi-stop routes using a greedy Nearest Neighbor
 * approach.
 * Respects precedence: Pickup must happen before Delivery.
 */
public class RouteOptimizer {

    private final CampusGraph graph;
    private final DijkstraShortestPath dijkstra;

    public RouteOptimizer(CampusGraph graph) {
        this.graph = graph;
        this.dijkstra = new DijkstraShortestPath();
    }

    /**
     * Optimizes the route for a set of orders starting from a given location.
     * 
     * @param startLocation Current driver location code
     * @param orders        List of orders to deliver
     * @return Ordered list of location codes (waypoints)
     */
    public MyLinkedList<String> optimizeRoute(String startLocation, MyLinkedList<DeliveryOrder> orders) {
        MyLinkedList<String> finalRoute = new MyLinkedList<>();
        String currentLocation = startLocation;

        // Track pending stops
        // We need a custom way to track valid next stops
        // 1. Pickups are valid if not yet picked up
        // 2. Dropoffs are valid ONLY if picked up

        // Since we can't use Java Collections, we'll use a boolean flag array or list
        // wrapper?
        // Let's use a custom class 'Stop'

        MyLinkedList<Stop> pendingStops = new MyLinkedList<>();

        for (DeliveryOrder order : orders) {
            // Add Pickup
            pendingStops.addLast(new Stop(order.getOrderId(), order.getPickupLocation(), true));
            // Add Dropoff (initially invalid/inactive until pickup visited?)
            // Or just check logic dynamically
            pendingStops.addLast(new Stop(order.getOrderId(), order.getDeliveryLocation(), false));
        }

        // We also need to know which orders have been picked up
        // Map<OrderId, Boolean> isPickedUp
        // Simple logic: maintain a list of 'Available Stops'
        // Initially: All Pickups are available.
        // When Pickup visited: Add corresponding Dropoff to available.

        // Let's simplify:
        // Pool of 'Active Targets'. Initially = all pickup locations.
        // Pool of 'Future Targets'. Initially = all delivery locations.

        MyLinkedList<Stop> activeTargets = new MyLinkedList<>();
        MyLinkedList<Stop> futureTargets = new MyLinkedList<>();

        for (DeliveryOrder order : orders) {
            activeTargets.addLast(new Stop(order.getOrderId(), order.getPickupLocation(), true)); // Pickup
            futureTargets.addLast(new Stop(order.getOrderId(), order.getDeliveryLocation(), false)); // Dropoff
        }

        // Start loop
        while (!activeTargets.isEmpty()) {
            // Find nearest target from 'activeTargets'
            Stop bestStop = null;
            int minDist = Integer.MAX_VALUE;

            for (Stop candidate : activeTargets) {
                PathResult result = dijkstra.findShortestPath(graph, currentLocation, candidate.location);
                if (result.isReachable() && result.getTotalDistance() < minDist) {
                    minDist = result.getTotalDistance();
                    bestStop = candidate;
                }
            }

            if (bestStop == null) {
                // Cannot reach any remaining target? Break to avoid infinite loop
                break;
            }

            // Move to best stop
            finalRoute.addLast(bestStop.location);
            currentLocation = bestStop.location;

            // Remove from active
            // Custom remove logic needed for MyLinkedList if not present?
            // We'll rebuild the list or remove by object
            activeTargets.remove(bestStop);

            // If it was a pickup, activate the corresponding dropoff
            if (bestStop.isPickup) {
                // Find the dropoff for this order in futureTargets
                Stop dropoffToActivate = null;
                for (Stop s : futureTargets) {
                    if (s.orderId.equals(bestStop.orderId) && !s.isPickup) {
                        dropoffToActivate = s;
                        break;
                    }
                }
                if (dropoffToActivate != null) {
                    futureTargets.remove(dropoffToActivate);
                    activeTargets.addLast(dropoffToActivate);
                }
            }
        }

        return finalRoute;
    }

    // Helper class
    private static class Stop {
        String orderId;
        String location;
        boolean isPickup;

        public Stop(String orderId, String location, boolean isPickup) {
            this.orderId = orderId;
            this.location = location;
            this.isPickup = isPickup;
        }
    }
}
