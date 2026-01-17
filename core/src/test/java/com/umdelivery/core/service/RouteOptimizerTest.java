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

        graph.addRoute("A", "B", 10);
        graph.addRoute("B", "A", 10);
        graph.addRoute("B", "C", 10);
        graph.addRoute("C", "B", 10);
        graph.addRoute("A", "D", 10);
        graph.addRoute("D", "A", 10);

        RouteOptimizer optimizer = new RouteOptimizer(graph);

        // ...
    }

    @Test
    public void testSimplePickupDropoff() {
        CampusGraph graph = new CampusGraph();
        graph.addLocation("DriverLoc");
        graph.addLocation("Pickup");
        graph.addLocation("Dropoff");

        graph.addRoute("DriverLoc", "Pickup", 10);
        graph.addRoute("Pickup", "DriverLoc", 10);
        graph.addRoute("Pickup", "Dropoff", 5);
        graph.addRoute("Dropoff", "Pickup", 5);

        RouteOptimizer optimizer = new RouteOptimizer(graph);

        MyLinkedList<DeliveryOrder> orders = new MyLinkedList<>();
        DeliveryOrder o1 = new DeliveryOrder("order1", "std1", "Pickup", "Dropoff", 1000L, 1);
        orders.addLast(o1);

        MyLinkedList<String> route = optimizer.optimizeRoute("DriverLoc", orders);

        // Expected: DriverLoc -> Pickup -> Dropoff
        Assertions.assertEquals(2, route.size());
        Assertions.assertEquals("Pickup", route.get(0));
        Assertions.assertEquals("Dropoff", route.get(1));

        System.out.println("Route 1: " + route);
    }

    @Test
    public void testMultiOrder() {
        // ...
        CampusGraph graph = new CampusGraph();
        graph.addLocation("A"); // Driver
        graph.addLocation("B"); // Pickup 1
        graph.addLocation("C"); // Drop 1
        graph.addLocation("D"); // Pickup 2

        graph.addRoute("A", "B", 5);
        graph.addRoute("B", "A", 5);
        graph.addRoute("B", "C", 5);
        graph.addRoute("C", "B", 5);
        graph.addRoute("A", "D", 20);
        graph.addRoute("D", "A", 20);
        graph.addRoute("C", "D", 100); // Far
        graph.addRoute("D", "C", 100);

        // ...

        RouteOptimizer optimizer = new RouteOptimizer(graph);

        MyLinkedList<DeliveryOrder> orders = new MyLinkedList<>();
        orders.addLast(new DeliveryOrder("o1", "s1", "B", "C", 1000L, 1));
        orders.addLast(new DeliveryOrder("o2", "s2", "D", "A", 1000L, 1));

        MyLinkedList<String> route = optimizer.optimizeRoute("A", orders);

        System.out.println("Route 2: " + route);

        Assertions.assertEquals(4, route.size());
        Assertions.assertEquals("B", route.get(0));
        Assertions.assertEquals("C", route.get(1));
        Assertions.assertEquals("D", route.get(2));
        Assertions.assertEquals("A", route.get(3));
    }
}
