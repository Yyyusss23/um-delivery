package com.umdelivery.core;

import com.umdelivery.core.ds.MyLinkedList;
import com.umdelivery.core.graph.*;
import com.umdelivery.core.model.*;
import com.umdelivery.core.service.DispatchService;
import com.umdelivery.core.store.*;
import java.util.*;

/**
 * Console application entry point for UM Delivery System.
 * Provides an interactive menu to demonstrate all features.
 */
public class App {
    private final CampusGraph graph;
    private final OrderStore orderStore;
    private final RiderStore riderStore;
    private final DispatchService dispatchService;
    private final Scanner scanner;
    private long orderSequence = 1; // For generating order times

    public App() {
        this.graph = new CampusGraph();
        this.orderStore = new OrderStore();
        this.riderStore = new RiderStore();
        this.dispatchService = new DispatchService(orderStore, riderStore, graph);
        this.scanner = new Scanner(System.in);
    }

    public static void main(String[] args) {
        App app = new App();
        app.loadSeedData();
        app.run();
    }

    /**
     * Load sample seed data for demonstration.
     */
    private void loadSeedData() {
        System.out.println("Loading seed data...");

        // Add campus locations
        String[] locations = {
                "Main Gate", "Library", "Cafeteria", "Engineering Block",
                "Science Block", "Sports Complex", "Hostel A", "Hostel B",
                "Admin Building", "Student Center"
        };
        for (String loc : locations) {
            graph.addLocation(loc);
        }

        // Add routes (undirected - both directions added automatically)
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

        // Add riders
        riderStore.addRider(new Rider("R001", "Ali", "Main Gate"));
        riderStore.addRider(new Rider("R002", "Mei Ling", "Cafeteria"));
        riderStore.addRider(new Rider("R003", "Raj", "Sports Complex"));

        // Add sample orders
        addSampleOrder("ORD001", "Ahmad", "Cafeteria", "Hostel A", 1);
        addSampleOrder("ORD002", "Sarah", "Library", "Engineering Block", 2);
        addSampleOrder("ORD003", "Wei Ming", "Cafeteria", "Hostel B", 1);

        System.out.println("Seed data loaded: " + graph.getLocationCount() + " locations, "
                + riderStore.getRiderCount() + " riders, " + orderStore.getOrderCount() + " orders");
        System.out.println();
    }

    private void addSampleOrder(String id, String student, String pickup, String delivery, int priority) {
        DeliveryOrder order = new DeliveryOrder(id, student, pickup, delivery, orderSequence++, priority);
        orderStore.addOrder(order);
    }

    /**
     * Main menu loop.
     */
    public void run() {
        while (true) {
            printMainMenu();
            String choice = scanner.nextLine().trim();

            switch (choice) {
                case "1":
                    manageLocations();
                    break;
                case "2":
                    manageOrders();
                    break;
                case "3":
                    manageRiders();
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
                    System.out.println("Invalid option. Please try again.");
            }
        }
    }

    private void printMainMenu() {
        System.out.println("\n========================================");
        System.out.println("    UM CAMPUS DELIVERY SYSTEM");
        System.out.println("========================================");
        System.out.println("1. Manage Locations & Routes");
        System.out.println("2. Manage Orders");
        System.out.println("3. Manage Riders");
        System.out.println("4. Dispatch (Assign/Complete/Cancel)");
        System.out.println("5. Search");
        System.out.println("6. Pathfinding Demo");
        System.out.println("7. Data Structure Info");
        System.out.println("0. Exit");
        System.out.print("\nSelect option: ");
    }

    // ==================== LOCATION MANAGEMENT ====================

    private void manageLocations() {
        while (true) {
            System.out.println("\n--- Location & Route Management ---");
            System.out.println("1. Add Location");
            System.out.println("2. Add Route");
            System.out.println("3. Display All Locations & Routes");
            System.out.println("0. Back");
            System.out.print("Select: ");

            String choice = scanner.nextLine().trim();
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
        String name = scanner.nextLine().trim();
        if (name.isEmpty()) {
            System.out.println("Location name cannot be empty.");
            return;
        }
        if (graph.hasLocation(name)) {
            System.out.println("Location already exists.");
            return;
        }
        graph.addLocation(name);
        System.out.println("Location '" + name + "' added.");
    }

    private void addRoute() {
        System.out.print("From location: ");
        String from = scanner.nextLine().trim();
        System.out.print("To location: ");
        String to = scanner.nextLine().trim();
        System.out.print("Distance: ");

        int distance;
        try {
            distance = Integer.parseInt(scanner.nextLine().trim());
            if (distance <= 0) {
                System.out.println("Distance must be positive.");
                return;
            }
        } catch (NumberFormatException e) {
            System.out.println("Invalid distance.");
            return;
        }

        graph.addRoute(from, to, distance);
        System.out.println("Route added: " + from + " <-> " + to + " (distance: " + distance + ")");
    }

    // ==================== ORDER MANAGEMENT ====================

    private void manageOrders() {
        while (true) {
            System.out.println("\n--- Order Management ---");
            System.out.println("1. Create New Order");
            System.out.println("2. View All Orders (creation order)");
            System.out.println("3. View Orders by Status");
            System.out.println("4. View Order Details");
            System.out.println("0. Back");
            System.out.print("Select: ");

            String choice = scanner.nextLine().trim();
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
                default:
                    System.out.println("Invalid option.");
            }
        }
    }

    private void createOrder() {
        System.out.print("Order ID: ");
        String orderId = scanner.nextLine().trim();
        if (orderStore.hasOrder(orderId)) {
            System.out.println("Order ID already exists.");
            return;
        }

        System.out.print("Student Name: ");
        String studentName = scanner.nextLine().trim();

        System.out.print("Pickup Location: ");
        String pickup = scanner.nextLine().trim();
        if (!graph.hasLocation(pickup)) {
            System.out.println("Warning: Pickup location not in graph.");
        }

        System.out.print("Delivery Location: ");
        String delivery = scanner.nextLine().trim();
        if (!graph.hasLocation(delivery)) {
            System.out.println("Warning: Delivery location not in graph.");
        }

        System.out.print("Priority (1=Urgent, 2=Normal): ");
        int priority;
        try {
            priority = Integer.parseInt(scanner.nextLine().trim());
            if (priority != 1 && priority != 2) {
                System.out.println("Priority must be 1 or 2. Setting to 2.");
                priority = 2;
            }
        } catch (NumberFormatException e) {
            System.out.println("Invalid priority. Setting to 2.");
            priority = 2;
        }

        DeliveryOrder order = new DeliveryOrder(orderId, studentName, pickup, delivery, orderSequence++, priority);
        orderStore.addOrder(order);
        System.out.println("Order created: " + order);
    }

    private void viewAllOrders() {
        System.out.println("\n=== All Orders (Creation Order) ===");
        MyLinkedList<DeliveryOrder> orders = orderStore.getAllOrders();
        if (orders.isEmpty()) {
            System.out.println("No orders found.");
            return;
        }
        for (DeliveryOrder order : orders) {
            System.out.println(order);
        }
    }

    private void viewOrdersByStatus() {
        System.out.println("\nSelect status:");
        System.out.println("1. PENDING");
        System.out.println("2. ASSIGNED");
        System.out.println("3. DELIVERING");
        System.out.println("4. DELIVERED");
        System.out.println("5. CANCELLED");
        System.out.print("Choice: ");

        String choice = scanner.nextLine().trim();
        OrderStatus status;
        switch (choice) {
            case "1":
                status = OrderStatus.PENDING;
                break;
            case "2":
                status = OrderStatus.ASSIGNED;
                break;
            case "3":
                status = OrderStatus.DELIVERING;
                break;
            case "4":
                status = OrderStatus.DELIVERED;
                break;
            case "5":
                status = OrderStatus.CANCELLED;
                break;
            default:
                System.out.println("Invalid choice.");
                return;
        }

        List<DeliveryOrder> orders = orderStore.getOrdersByStatus(status);
        System.out.println("\n=== Orders with status: " + status + " ===");
        if (orders.isEmpty()) {
            System.out.println("No orders found.");
        } else {
            for (DeliveryOrder order : orders) {
                System.out.println(order);
            }
        }
    }

    private void viewOrderDetails() {
        System.out.print("Enter Order ID: ");
        String orderId = scanner.nextLine().trim();
        DeliveryOrder order = orderStore.getOrderById(orderId);
        if (order == null) {
            System.out.println("Order not found.");
        } else {
            System.out.println("\n" + order);
        }
    }

    // ==================== RIDER MANAGEMENT ====================

    private void manageRiders() {
        while (true) {
            System.out.println("\n--- Rider Management ---");
            System.out.println("1. Add New Rider");
            System.out.println("2. View All Riders");
            System.out.println("3. View Available Riders");
            System.out.println("4. View Rider Details");
            System.out.println("0. Back");
            System.out.print("Select: ");

            String choice = scanner.nextLine().trim();
            switch (choice) {
                case "1":
                    addRider();
                    break;
                case "2":
                    viewAllRiders();
                    break;
                case "3":
                    viewAvailableRiders();
                    break;
                case "4":
                    viewRiderDetails();
                    break;
                case "0":
                    return;
                default:
                    System.out.println("Invalid option.");
            }
        }
    }

    private void addRider() {
        System.out.print("Rider ID: ");
        String riderId = scanner.nextLine().trim();
        if (riderStore.hasRider(riderId)) {
            System.out.println("Rider ID already exists.");
            return;
        }

        System.out.print("Name: ");
        String name = scanner.nextLine().trim();

        System.out.print("Current Location: ");
        String location = scanner.nextLine().trim();
        if (!graph.hasLocation(location)) {
            System.out.println("Warning: Location not in graph.");
        }

        Rider rider = new Rider(riderId, name, location);
        riderStore.addRider(rider);
        System.out.println("Rider added: " + rider);
    }

    private void viewAllRiders() {
        System.out.println("\n=== All Riders ===");
        Collection<Rider> riders = riderStore.getAllRiders();
        if (riders.isEmpty()) {
            System.out.println("No riders found.");
            return;
        }
        for (Rider rider : riders) {
            System.out.println(rider);
        }
    }

    private void viewAvailableRiders() {
        System.out.println("\n=== Available Riders ===");
        List<Rider> riders = riderStore.getAvailableRiders();
        if (riders.isEmpty()) {
            System.out.println("No available riders.");
            return;
        }
        for (Rider rider : riders) {
            System.out.println(rider);
        }
    }

    private void viewRiderDetails() {
        System.out.print("Enter Rider ID: ");
        String riderId = scanner.nextLine().trim();
        Rider rider = riderStore.getRiderById(riderId);
        if (rider == null) {
            System.out.println("Rider not found.");
        } else {
            System.out.println("\n" + rider);
        }
    }

    // ==================== DISPATCH ====================

    private void dispatchMenu() {
        while (true) {
            System.out.println("\n--- Dispatch Operations ---");
            System.out.println("1. Assign Order to Rider");
            System.out.println("2. Complete Order");
            System.out.println("3. Cancel Order");
            System.out.println("4. View Next Pending Order");
            System.out.println("0. Back");
            System.out.print("Select: ");

            String choice = scanner.nextLine().trim();
            switch (choice) {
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
                    viewNextPending();
                    break;
                case "0":
                    return;
                default:
                    System.out.println("Invalid option.");
            }
        }
    }

    private void assignOrder() {
        // Show pending orders
        List<DeliveryOrder> pending = orderStore.getOrdersByStatus(OrderStatus.PENDING);
        if (pending.isEmpty()) {
            System.out.println("No pending orders to assign.");
            return;
        }
        System.out.println("\nPending Orders:");
        for (DeliveryOrder order : pending) {
            System.out.println("  " + order.getOrderId() + ": " + order.getStudentName()
                    + " (" + order.getPickupLocation() + " -> " + order.getDeliveryLocation() + ")");
        }

        // Show available riders
        List<Rider> available = riderStore.getAvailableRiders();
        if (available.isEmpty()) {
            System.out.println("No available riders.");
            return;
        }
        System.out.println("\nAvailable Riders:");
        for (Rider rider : available) {
            System.out.println("  " + rider.getRiderId() + ": " + rider.getName()
                    + " at " + rider.getCurrentLocation());
        }

        System.out.print("\nEnter Order ID to assign: ");
        String orderId = scanner.nextLine().trim();
        System.out.print("Enter Rider ID: ");
        String riderId = scanner.nextLine().trim();

        PathResult result = dispatchService.assignOrder(orderId, riderId);
        if (result != null && result.isReachable()) {
            System.out.println("\nDelivery Route:");
            System.out.println("  Path: " + String.join(" -> ", result.getPath()));
            System.out.println("  Total Distance: " + result.getTotalDistance() + " meters");
        }
    }

    private void completeOrder() {
        // Show assigned orders
        List<DeliveryOrder> assigned = orderStore.getOrdersByStatus(OrderStatus.ASSIGNED);
        if (assigned.isEmpty()) {
            System.out.println("No orders currently being delivered.");
            return;
        }
        System.out.println("\nOrders in progress:");
        for (DeliveryOrder order : assigned) {
            System.out.println("  " + order);
        }

        System.out.print("\nEnter Order ID to complete: ");
        String orderId = scanner.nextLine().trim();
        dispatchService.completeOrder(orderId);
    }

    private void cancelOrder() {
        System.out.print("Enter Order ID to cancel: ");
        String orderId = scanner.nextLine().trim();
        dispatchService.cancelOrder(orderId);
    }

    private void viewNextPending() {
        DeliveryOrder next = dispatchService.getNextPendingOrder();
        if (next == null) {
            System.out.println("No pending orders in queue.");
        } else {
            System.out.println("\nNext order to dispatch (highest priority):");
            System.out.println("  " + next);
        }
    }

    // ==================== SEARCH ====================

    private void searchMenu() {
        while (true) {
            System.out.println("\n--- Search ---");
            System.out.println("1. Search Order by ID");
            System.out.println("2. Search Orders by Student Name");
            System.out.println("3. Search Orders by Status");
            System.out.println("4. Search Rider by ID");
            System.out.println("0. Back");
            System.out.print("Select: ");

            String choice = scanner.nextLine().trim();
            switch (choice) {
                case "1":
                    System.out.print("Order ID: ");
                    String orderId = scanner.nextLine().trim();
                    DeliveryOrder order = orderStore.getOrderById(orderId);
                    if (order == null) {
                        System.out.println("Order not found.");
                    } else {
                        System.out.println(order);
                    }
                    break;
                case "2":
                    System.out.print("Student Name: ");
                    String name = scanner.nextLine().trim();
                    List<DeliveryOrder> byName = orderStore.searchByStudentName(name);
                    if (byName.isEmpty()) {
                        System.out.println("No orders found.");
                    } else {
                        for (DeliveryOrder o : byName) {
                            System.out.println(o);
                        }
                    }
                    break;
                case "3":
                    viewOrdersByStatus();
                    break;
                case "4":
                    System.out.print("Rider ID: ");
                    String riderId = scanner.nextLine().trim();
                    Rider rider = riderStore.getRiderById(riderId);
                    if (rider == null) {
                        System.out.println("Rider not found.");
                    } else {
                        System.out.println(rider);
                    }
                    break;
                case "0":
                    return;
                default:
                    System.out.println("Invalid option.");
            }
        }
    }

    // ==================== PATHFINDING DEMO ====================

    private void pathfindingDemo() {
        System.out.println("\n--- Pathfinding Demo (Dijkstra) ---");
        System.out.println("Available locations:");
        for (String loc : graph.getAllLocations()) {
            System.out.print("  " + loc);
        }
        System.out.println();

        System.out.print("\nFrom: ");
        String from = scanner.nextLine().trim();
        System.out.print("To: ");
        String to = scanner.nextLine().trim();

        PathResult result = dispatchService.calculatePath(from, to);
        if (result.isReachable()) {
            System.out.println("\nShortest Path Found:");
            System.out.println("  " + result);
        } else {
            System.out.println("No path found between " + from + " and " + to);
        }
    }

    // ==================== DATA STRUCTURE INFO ====================

    /**
     * Display information about the data structures used in this system.
     * Useful for viva/presentation explanations.
     */
    private void showDataStructureInfo() {
        System.out.println("\n╔══════════════════════════════════════════════════════════════════╗");
        System.out.println("║           DATA STRUCTURES & ALGORITHMS USED                      ║");
        System.out.println("╠══════════════════════════════════════════════════════════════════╣");

        System.out.println("║                                                                  ║");
        System.out.println("║  1. GRAPH (Campus Map)                                           ║");
        System.out.println("║     Structure: HashMap<String, List<Edge>>                       ║");
        System.out.println("║     Type: Adjacency List (UNDIRECTED, WEIGHTED)                  ║");
        System.out.println("║     Time: addLocation O(1), addRoute O(1), getNeighbors O(1)     ║");
        System.out.println("║                                                                  ║");

        System.out.println("║  2. SHORTEST PATH                                                ║");
        System.out.println("║     Algorithm: Dijkstra (for WEIGHTED graphs)                    ║");
        System.out.println("║     Uses: PriorityQueue for greedy vertex selection              ║");
        System.out.println("║     Time Complexity: O(E log V)                                  ║");
        System.out.println("║     - E = number of edges (routes)                               ║");
        System.out.println("║     - V = number of vertices (locations)                         ║");
        System.out.println("║                                                                  ║");

        System.out.println("║  3. PRIORITY QUEUE (Order Dispatch)                              ║");
        System.out.println("║     Structure: PriorityQueue<DeliveryOrder>                      ║");
        System.out.println("║     Ordering: Priority ASC (1=urgent first), then OrderTime ASC  ║");
        System.out.println("║     Pattern: LAZY DELETION                                       ║");
        System.out.println("║     - Skip cancelled/assigned orders when polling                ║");
        System.out.println("║     - Avoids O(n) remove operation                               ║");
        System.out.println("║     Time: insert O(log n), poll O(log n)                         ║");
        System.out.println("║                                                                  ║");

        System.out.println("║  4. HASHMAP (Fast Lookup)                                        ║");
        System.out.println("║     ordersById: HashMap<String, DeliveryOrder>                   ║");
        System.out.println("║     ridersById: HashMap<String, Rider>                           ║");
        System.out.println("║     Time: get/put O(1) average                                   ║");
        System.out.println("║                                                                  ║");

        System.out.println("║  5. CUSTOM LINKED LIST (Order History)                           ║");
        System.out.println("║     Structure: MyLinkedList<T> (Doubly-Linked)                   ║");
        System.out.println("║     Purpose: Maintain orders in creation order                   ║");
        System.out.println("║     Time: addLast O(1), traverse O(n)                            ║");
        System.out.println("║                                                                  ║");
        System.out.println("╚══════════════════════════════════════════════════════════════════╝");

        System.out.println("\nCurrent System State:");
        System.out.println("  Locations in graph: " + graph.getLocationCount());
        System.out.println("  Orders stored: " + orderStore.getOrderCount());
        System.out.println("  Pending orders: " + orderStore.getPendingCount());
        System.out.println("  Total riders: " + riderStore.getRiderCount());
        System.out.println("  Available riders: " + riderStore.getAvailableCount());
    }
}
