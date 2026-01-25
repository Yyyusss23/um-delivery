package com.umdelivery.core.service;

import com.umdelivery.core.graph.CampusGraph;
import com.umdelivery.core.graph.DijkstraShortestPath;
import com.umdelivery.core.graph.PathResult;
import com.umdelivery.core.model.DeliveryOrder;
import com.umdelivery.core.ds.MyLinkedList;
import com.umdelivery.core.ds.MyIterator;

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

        MyLinkedList<Stop> activeTargets = new MyLinkedList<>();
        MyLinkedList<Stop> futureTargets = new MyLinkedList<>();

        // Build initial targets
        MyIterator<DeliveryOrder> orderIter = orders.iterator();
        while (orderIter.hasNext()) {
            DeliveryOrder order = orderIter.next();
            activeTargets.addLast(new Stop(order.getOrderId(), order.getPickupLocation(), true));
            futureTargets.addLast(new Stop(order.getOrderId(), order.getDeliveryLocation(), false));
        }

        // Main loop
        while (!activeTargets.isEmpty()) {
            Stop bestStop = null;
            int minDist = Integer.MAX_VALUE;

            // Find nearest target
            MyIterator<Stop> targetIter = activeTargets.iterator();
            while (targetIter.hasNext()) {
                Stop candidate = targetIter.next();
                PathResult result = dijkstra.findShortestPath(graph, currentLocation, candidate.location);
                if (result.isReachable() && result.getTotalDistance() < minDist) {
                    minDist = result.getTotalDistance();
                    bestStop = candidate;
                }
            }

            if (bestStop == null) {
                break;
            }

            finalRoute.addLast(bestStop.location);
            currentLocation = bestStop.location;
            activeTargets.remove(bestStop);

            // If pickup, activate corresponding dropoff
            if (bestStop.isPickup) {
                Stop dropoffToActivate = null;
                MyIterator<Stop> futureIter = futureTargets.iterator();
                while (futureIter.hasNext()) {
                    Stop s = futureIter.next();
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
