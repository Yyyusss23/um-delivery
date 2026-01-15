package com.umdelivery.core.service;

import com.umdelivery.core.graph.CampusGraph;
import com.umdelivery.core.model.DeliveryOrder;
import com.umdelivery.core.model.OrderStatus;
import com.umdelivery.core.ds.MyLinkedList;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.Assertions;

public class RouteOptimizerTest {

    @Test
    public void testOptimizeRoute() {
        // Setup simple graph
        // A --10--> B --10--> C
        // |
        // 10
        // |
        // D

        CampusGraph graph = new CampusGraph();
        graph.addLocation("A");
        graph.addLocation("B");
        graph.addLocation("C");
        graph.addLocation("D");

        graph.addEdge("A", "B", 10);
        graph.addEdge("B", "A", 10);
        graph.addEdge("B", "C", 10);
        graph.addEdge("C", "B", 10);
        graph.addEdge("A", "D", 10);
        graph.addEdge("D", "A", 10);

        RouteOptimizer optimizer = new RouteOptimizer(graph);

        // Scenario:
        // Driver at A.
        // Order 1: Pickup B, Deliver C.
        // Order 2: Pickup D, Deliver A (Circular, but D is closer to A than B is to A?
        // No, equal distance 10).
        // Let's make D closer. A->D = 5.
        // Re-setup graph for clearer test.
    }

    @Test
    public void testSimplePickupDropoff() {
        CampusGraph graph = new CampusGraph();
        graph.addLocation("DriverLoc");
        graph.addLocation("Pickup");
        graph.addLocation("Dropoff");

        graph.addEdge("DriverLoc", "Pickup", 10);
        graph.addEdge("Pickup", "DriverLoc", 10);
        graph.addEdge("Pickup", "Dropoff", 5);
        graph.addEdge("Dropoff", "Pickup", 5);

        RouteOptimizer optimizer = new RouteOptimizer(graph);

        MyLinkedList<DeliveryOrder> orders = new MyLinkedList<>();
        DeliveryOrder o1 = new DeliveryOrder("order1", "std1", "Pickup", "Dropoff", 1);
        orders.addLast(o1);

        MyLinkedList<String> route = optimizer.optimizeRoute("DriverLoc", orders);

        // Expected: DriverLoc -> Pickup -> Dropoff
        assertEquals(2, route.size());
        assertEquals("Pickup", route.get(0));
        assertEquals("Dropoff", route.get(1));

        System.out.println("Route 1: " + route);
    }

    @Test
    public void testMultiOrder() {
        // A -> B (5), B -> C (5). A -> D (20).
        // Driver at A.
        // Order 1: Pickup B, Drop C.
        // Order 2: Pickup D, Drop A.
        // Nearest neighbor from A: B (dist 5) vs D (dist 20).
        // Should pick B first.

        CampusGraph graph = new CampusGraph();
        graph.addLocation("A"); // Driver
        graph.addLocation("B"); // Pickup 1
        graph.addLocation("C"); // Drop 1
        graph.addLocation("D"); // Pickup 2

        graph.addEdge("A", "B", 5);
        graph.addEdge("B", "A", 5);
        graph.addEdge("B", "C", 5);
        graph.addEdge("C", "B", 5);
        graph.addEdge("A", "D", 20);
        graph.addEdge("D", "A", 20);
        graph.addEdge("C", "D", 100); // Far
        graph.addEdge("D", "C", 100);

        // Actually dist(C, D) should be considered too.
        // From C (after Drop 1), nearest is D?
        // Let's trace.
        // Start A. Active Ops: Pickup B (dist 5), Pickup D (dist 20).
        // Go A -> B. Route: [B]. Current: B.
        // Active: Drop C (active now!), Pickup D.
        // From B: Dist to C = 5. Dist to D = B->A->D = 5+20 = 25.
        // Choose C.
        // Go B -> C. Route: [B, C]. Current: C.
        // Active: Pickup D.
        // From C: Dist to D = 100 (direct) or C->B->A->D = 5+5+20 = 30.
        // Choose D (via shortest path).
        // Go C -> D. Route: [B, C, D]. Current: D.
        // Active: Drop A (active now!).
        // From D: Dist to A = 20.
        // Go D -> A. Route: [B, C, D, A].

        RouteOptimizer optimizer = new RouteOptimizer(graph);

        MyLinkedList<DeliveryOrder> orders = new MyLinkedList<>();
        orders.addLast(new DeliveryOrder("o1", "s1", "B", "C", 1));
        orders.addLast(new DeliveryOrder("o2", "s2", "D", "A", 1));

        MyLinkedList<String> route = optimizer.optimizeRoute("A", orders);

        System.out.println("Route 2: " + route);

        assertEquals(4, route.size());
        assertEquals("B", route.get(0));
        assertEquals("C", route.get(1));
        assertEquals("D", route.get(2));
        assertEquals("A", route.get(3));
    }
}
