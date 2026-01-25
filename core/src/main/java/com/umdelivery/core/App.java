package com.umdelivery.core;

import com.umdelivery.core.ds.MyLinkedList;
import com.umdelivery.core.graph.*;
import com.umdelivery.core.model.*;
import com.umdelivery.core.service.DispatchService;
import com.umdelivery.core.store.*;

import com.umdelivery.core.ds.MyIterator;

/**
 * Console entry point used for local demo/testing of core features.
 */
public class App {
    private final CampusGraph graph;
    private final OrderStore orderStore;
    private final DriverStore driverStore;
    private final DispatchService dispatchService;
    private final java.io.BufferedReader reader;
    private long orderSequence = 1;

    public App() {
        this.graph = new CampusGraph();
        this.orderStore = new OrderStore();
        this.driverStore = new DriverStore();
        this.dispatchService = new DispatchService(orderStore, driverStore, graph);
        this.reader = new java.io.BufferedReader(new java.io.InputStreamReader(System.in));
    }

    public static void main(String[] args) {
        App app = new App();
        app.loadSeedData();
        app.run();
    }

    private void loadSeedData() {
        System.out.println("Loading seed data...");

        String[] locations = {
                "Main Gate", "Library", "Cafeteria", "Engineering Block",
                "Science Block", "Sports Complex", "Hostel A", "Hostel B",
                "Admin Building", "Student Center"
        };
        for (int i = 0; i < locations.length; i++) {
            graph.addLocation(locations[i]);
        }

        graph.addRoute("Main Gate", "Library", 100);
        graph.addRoute("Main Gate", "Admin Building", 150);
        graph.addRoute("Library", "Cafeteria", 80);
        graph.addRoute("Library", "Engineering Block", 120);
        graph.addRoute("Cafeteria", "Student Center", 60);
        graph.addRoute("Cafeteria", "Science Block", 90);
        graph.addRoute("Engineering Block", "Science Block", 70);
        graph.addRoute("Science Block", "Sports Complex", 110);
        graph.addRoute("Sports Complex", "Hostel A", 80);
        graph.addRoute("Sports Complex", "Hostel B", 100);
        graph.addRoute("Hostel A", "Hostel B", 50);
        graph.addRoute("Student Center", "Hostel A", 130);
        graph.addRoute("Admin Building", "Student Center", 90);

        // Drivers with String location constructor (Lat/Lon default to 0)
        driverStore.addDriver(new Driver("DR001", "Ali", "Main Gate"));
        driverStore.addDriver(new Driver("DR002", "Mei Ling", "Cafeteria"));
        driverStore.addDriver(new Driver("DR003", "Raj", "Sports Complex"));

        addSampleOrder("ORD001", "Ahmad", "Cafeteria", "Hostel A", 1);
        addSampleOrder("ORD002", "Sarah", "Library", "Engineering Block", 2);
        addSampleOrder("ORD003", "Wei Ming", "Cafeteria", "Hostel B", 1);

        System.out.println("Seed data loaded: " + graph.getLocationCount() + " locations, "
                + driverStore.getDriverCount() + " drivers, " + orderStore.getOrderCount() + " orders");
        System.out.println();
    }

    private void addSampleOrder(String id, String student, String pickup, String delivery, int priority) {
        DeliveryOrder order = new DeliveryOrder(id, student, pickup, delivery, orderSequence++, priority);
        orderStore.addOrder(order);
    }

    public void run() {
        while (true) {
            printMainMenu();
            String choice = readLine();

            switch (choice) {
                case "1":
                    manageLocations();
                    break;
                case "2":
                    manageOrders();
                    break;
                case "3":
                    manageDrivers();
                    break;
                case "4":
                    dispatchMenu();
                    break;
                case "5":
                    searchMenu();
                    break;
                case "6":
                    pathfindingDemo();
                    break;
                case "7":
                    showDataStructureInfo();
                    break;
                case "0":
                    System.out.println("Goodbye!");
                    return;
                default:
                    System.out.println("Invalid option.");
            }
        }
    }

    private String readLine() {
        try {
            String line = reader.readLine();
            return line != null ? line.trim() : "";
        } catch (java.io.IOException e) {
            return "";
        }
    }

    private void printMainMenu() {
        System.out.println("\n========================================");
        System.out.println("    UM CAMPUS DELIVERY SYSTEM");
        System.out.println("========================================");
        System.out.println("1. Manage Locations & Routes");
        System.out.println("2. Manage Orders");
        System.out.println("3. Manage Drivers");
        System.out.println("4. Dispatch (Assign/Complete/Cancel)");
        System.out.println("5. Search");
        System.out.println("6. Pathfinding Demo");
        System.out.println("7. Data Structure Info");
        System.out.println("0. Exit");
        System.out.print("\nSelect option: ");
    }

    private void manageLocations() {
        while (true) {
            System.out.println("\n--- Location & Route Management ---");
            System.out.println("1. Add Location");
            System.out.println("2. Add Route");
            System.out.println("3. Display All Locations & Routes");
            System.out.println("0. Back");
            System.out.print("Select: ");

            String choice = readLine();
            switch (choice) {
                case "1":
                    addLocation();
                    break;
                case "2":
                    addRoute();
                    break;
                case "3":
                    graph.displayAdjacencyList();
                    break;
                case "0":
                    return;
                default:
                    System.out.println("Invalid option.");
            }
        }
    }

    private void addLocation() {
        System.out.print("Enter location name: ");
        String name = readLine();
        if (name.isEmpty() || graph.hasLocation(name)) {
            System.out.println("Invalid or duplicate location.");
            return;
        }
        graph.addLocation(name);
        System.out.println("Location '" + name + "' added.");
    }

    private void addRoute() {
        System.out.print("From: ");
        String from = readLine();
        System.out.print("To: ");
        String to = readLine();
        System.out.print("Distance: ");
        try {
            int distance = Integer.parseInt(readLine());
            graph.addRoute(from, to, distance);
            System.out.println("Route added.");
        } catch (NumberFormatException e) {
            System.out.println("Invalid distance.");
        }
    }

    private void manageOrders() {
        while (true) {
            System.out.println("\n--- Order Management ---");
            System.out.println("1. Create New Order");
            System.out.println("2. View All Orders");
            System.out.println("3. View Orders by Status");
            System.out.println("4. View Order Details");
            System.out.println("0. Back");
            System.out.print("Select: ");

            String choice = readLine();
            switch (choice) {
                case "1":
                    createOrder();
                    break;
                case "2":
                    viewAllOrders();
                    break;
                case "3":
                    viewOrdersByStatus();
                    break;
                case "4":
                    viewOrderDetails();
                    break;
                case "0":
                    return;
            }
        }
    }

    private void createOrder() {
        System.out.print("Order ID: ");
        String id = readLine();
        if (orderStore.hasOrder(id)) {
            System.out.println("Exists.");
            return;
        }
        System.out.print("Student: ");
        String student = readLine();
        System.out.print("Pickup: ");
        String pickup = readLine();
        System.out.print("Delivery: ");
        String delivery = readLine();
        System.out.print("Priority (1/2): ");
        int prio = 2;
        try {
            prio = Integer.parseInt(readLine());
        } catch (Exception e) {
        }

        DeliveryOrder order = new DeliveryOrder(id, student, pickup, delivery, orderSequence++, prio);
        orderStore.addOrder(order);
        System.out.println("Created: " + order);
    }

    private void viewAllOrders() {
        MyLinkedList<DeliveryOrder> orders = orderStore.getAllOrders();
        MyIterator<DeliveryOrder> it = orders.iterator();
        while (it.hasNext()) {
            System.out.println(it.next());
        }
    }

    private void viewOrdersByStatus() {
        System.out.println("1.PENDING 2.ASSIGNED 3.DELIVERING 4.DELIVERED 5.CANCELLED");
        String ch = readLine();
        OrderStatus s = OrderStatus.PENDING;
        if (ch.equals("2"))
            s = OrderStatus.ASSIGNED;
        if (ch.equals("3"))
            s = OrderStatus.DELIVERING;
        if (ch.equals("4"))
            s = OrderStatus.DELIVERED;
        if (ch.equals("5"))
            s = OrderStatus.CANCELLED;

        MyLinkedList<DeliveryOrder> orders = orderStore.getOrdersByStatus(s);
        MyIterator<DeliveryOrder> it = orders.iterator();
        while (it.hasNext()) {
            System.out.println(it.next());
        }
    }

    private void viewOrderDetails() {
        System.out.print("ID: ");
        DeliveryOrder o = orderStore.getOrderById(readLine());
        if (o != null)
            System.out.println(o);
        else
            System.out.println("Not found");
    }

    private void manageDrivers() {
        while (true) {
            System.out.println("\n1.Add 2.ViewAll 3.ViewAvail 4.Details 0.Back");
            String ch = readLine();
            switch (ch) {
                case "1":
                    addDriver();
                    break;
                case "2":
                    MyLinkedList<Driver> all = driverStore.getAllDrivers();
                    if (all.isEmpty())
                        System.out.println("No drivers found.");
                    else {
                        MyIterator<Driver> it = all.iterator();
                        while (it.hasNext()) {
                            System.out.println(it.next());
                        }
                    }
                    break;
                case "3":
                    MyLinkedList<Driver> avail = driverStore.getAvailableDrivers();
                    MyIterator<Driver> it = avail.iterator();
                    while (it.hasNext()) {
                        System.out.println(it.next());
                    }
                    break;
                case "4":
                    System.out.print("ID: ");
                    Driver r = driverStore.getDriverById(readLine());
                    System.out.println(r != null ? r : "Not found");
                    break;
                case "0":
                    return;
            }
        }
    }

    private void addDriver() {
        System.out.print("ID: ");
        String id = readLine();
        System.out.print("Name: ");
        String name = readLine();
        System.out.print("Location (Node Name): ");
        String loc = readLine();
        // Console app uses Node Name primarily
        driverStore.addDriver(new Driver(id, name, loc));
        System.out.println("Added.");
    }

    private void dispatchMenu() {
        while (true) {
            System.out.println("\n1.Assign 2.Complete 3.Cancel 4.NextPending 0.Back");
            String ch = readLine();
            switch (ch) {
                case "1":
                    assignOrder();
                    break;
                case "2":
                    completeOrder();
                    break;
                case "3":
                    cancelOrder();
                    break;
                case "4":
                    DeliveryOrder next = dispatchService.getNextPendingOrder();
                    System.out.println(next != null ? next : "None pending");
                    break;
                case "0":
                    return;
            }
        }
    }

    private void assignOrder() {
        System.out.print("Order ID: ");
        String oid = readLine();
        System.out.print("Driver ID: ");
        String rid = readLine();
        PathResult res = dispatchService.assignOrder(oid, rid);
        if (res != null) {
            System.out.println("Assigned. Dist: " + res.getTotalDistance());
            System.out.println("Path: " + res);
        }
    }

    private void completeOrder() {
        System.out.print("Order ID: ");
        if (dispatchService.completeOrder(readLine()))
            System.out.println("Completed.");
    }

    private void cancelOrder() {
        System.out.print("Order ID: ");
        if (dispatchService.cancelOrder(readLine()))
            System.out.println("Cancelled.");
    }

    private void searchMenu() {
        System.out.println("1.By OrderID 2.By Student");
        String ch = readLine();
        if (ch.equals("1"))
            viewOrderDetails();
        if (ch.equals("2")) {
            System.out.print("Name: ");
            MyLinkedList<DeliveryOrder> list = orderStore.searchByStudentName(readLine());
            MyIterator<DeliveryOrder> it = list.iterator();
            while (it.hasNext()) {
                System.out.println(it.next());
            }
        }
    }

    private void pathfindingDemo() {
        System.out.print("From: ");
        String f = readLine();
        System.out.print("To: ");
        String t = readLine();
        PathResult r = dispatchService.calculatePath(f, t);
        System.out.println(r.isReachable() ? r : "Unreachable");
    }

    private void showDataStructureInfo() {
        System.out.println("--- CUSTOM DATA STRUCTURES ---");
        System.out.println("1. MyHashMap (Separate Chaining)");
        System.out.println("2. MyLinkedList (Doubly Linked)");
        System.out.println("3. MinHeap (Priority Queue)");
        System.out.println("4. Dijkstra (Custom Implementation)");
    }
}
