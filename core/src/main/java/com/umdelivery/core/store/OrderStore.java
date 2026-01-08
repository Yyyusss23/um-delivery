package com.umdelivery.core.store;

import com.umdelivery.core.ds.MyLinkedList;
import com.umdelivery.core.model.DeliveryOrder;
import com.umdelivery.core.model.OrderStatus;
import java.util.*;

/**
 * Store for managing delivery orders.
 * 
 * Data Structures:
 * 1. HashMap<String, DeliveryOrder> ordersById - O(1) lookup by ID
 * 2. PriorityQueue<DeliveryOrder> pendingOrders - orders sorted by
 * priority/time
 * 3. MyLinkedList<DeliveryOrder> allOrders - maintains creation order
 * 
 * Priority Queue Ordering:
 * - Lower priority number first (1 = urgent is higher priority than 2 = normal)
 * - If same priority, earlier orderTime first
 * 
 * IMPORTANT: Uses lazy deletion pattern for PriorityQueue
 * - When polling, skip orders that are no longer PENDING
 * - This handles cancelled/assigned orders efficiently without O(n) remove
 */
public class OrderStore {
    // O(1) lookup by order ID
    private final HashMap<String, DeliveryOrder> ordersById;

    // Priority queue for pending orders (lazy deletion pattern)
    // Priority: lower priority number first, then earlier orderTime
    private final PriorityQueue<DeliveryOrder> pendingOrders;

    // All orders in creation order
    private final MyLinkedList<DeliveryOrder> allOrders;

    public OrderStore() {
        this.ordersById = new HashMap<>();

        // Comparator: priority ASC (1 before 2), then orderTime ASC (earlier first)
        this.pendingOrders = new PriorityQueue<>((o1, o2) -> {
            if (o1.getPriority() != o2.getPriority()) {
                return Integer.compare(o1.getPriority(), o2.getPriority());
            }
            return Long.compare(o1.getOrderTime(), o2.getOrderTime());
        });

        this.allOrders = new MyLinkedList<>();
    }

    /**
     * Add a new order to all data structures.
     * Time: O(log n) for PQ insertion
     */
    public void addOrder(DeliveryOrder order) {
        ordersById.put(order.getOrderId(), order);
        pendingOrders.offer(order);
        allOrders.addLast(order);
    }

    /**
     * Get order by ID.
     * Time: O(1) average
     */
    public DeliveryOrder getOrderById(String orderId) {
        return ordersById.get(orderId);
    }

    /**
     * Get the next pending order to dispatch (highest priority, earliest time).
     * Uses lazy deletion: skips orders that are no longer PENDING.
     * Time: O(log n) amortized
     * 
     * @return Next pending order, or null if none available
     */
    public DeliveryOrder getNextPendingOrder() {
        // Lazy deletion: keep polling until we find a PENDING order
        while (!pendingOrders.isEmpty()) {
            DeliveryOrder order = pendingOrders.peek();

            // Check if this order is still PENDING
            if (order.getStatus() == OrderStatus.PENDING) {
                return order; // Return but don't remove yet
            }

            // Order was cancelled/assigned, remove and continue
            pendingOrders.poll();
        }
        return null;
    }

    /**
     * Remove the next pending order from the queue (for dispatch).
     * Time: O(log n)
     */
    public DeliveryOrder pollNextPendingOrder() {
        // Lazy deletion: keep polling until we find a PENDING order
        while (!pendingOrders.isEmpty()) {
            DeliveryOrder order = pendingOrders.poll();

            if (order.getStatus() == OrderStatus.PENDING) {
                return order;
            }
            // Otherwise skip (already cancelled/assigned)
        }
        return null;
    }

    /**
     * Get all orders in creation order.
     */
    public MyLinkedList<DeliveryOrder> getAllOrders() {
        return allOrders;
    }

    /**
     * Get orders filtered by status.
     * Time: O(n)
     */
    public List<DeliveryOrder> getOrdersByStatus(OrderStatus status) {
        List<DeliveryOrder> result = new ArrayList<>();
        for (DeliveryOrder order : allOrders) {
            if (order.getStatus() == status) {
                result.add(order);
            }
        }
        return result;
    }

    /**
     * Search orders by student name (case-insensitive partial match).
     * Time: O(n)
     */
    public List<DeliveryOrder> searchByStudentName(String name) {
        List<DeliveryOrder> result = new ArrayList<>();
        String searchLower = name.toLowerCase();
        for (DeliveryOrder order : allOrders) {
            if (order.getStudentName().toLowerCase().contains(searchLower)) {
                result.add(order);
            }
        }
        return result;
    }

    /**
     * Check if an order exists.
     */
    public boolean hasOrder(String orderId) {
        return ordersById.containsKey(orderId);
    }

    /**
     * Get count of all orders.
     */
    public int getOrderCount() {
        return ordersById.size();
    }

    /**
     * Get count of pending orders (lazy count).
     */
    public int getPendingCount() {
        int count = 0;
        for (DeliveryOrder order : ordersById.values()) {
            if (order.getStatus() == OrderStatus.PENDING) {
                count++;
            }
        }
        return count;
    }
}
