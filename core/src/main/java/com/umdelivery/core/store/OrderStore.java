package com.umdelivery.core.store;

import com.umdelivery.core.ds.MinHeap;
import com.umdelivery.core.ds.MyHashMap;
import com.umdelivery.core.ds.MyIterator;
import com.umdelivery.core.ds.MyLinkedList;
import com.umdelivery.core.model.DeliveryOrder;
import com.umdelivery.core.model.OrderStatus;

/**
 * Store for managing delivery orders.
 * 
 * REWRITTEN: strict no-library implementation.
 * 
 * Data Structures:
 * 1. MyHashMap<String, DeliveryOrder> - O(1) lookup
 * 2. MinHeap<OrderWrapper> - Priority Queue
 * 3. MyLinkedList<DeliveryOrder> - Creation order
 */
public class OrderStore {
    // Custom wrapper to make Order comparable for MinHeap without modifying model
    private static class OrderWrapper implements Comparable<OrderWrapper> {
        DeliveryOrder order;

        public OrderWrapper(DeliveryOrder order) {
            this.order = order;
        }

        @Override
        public int compareTo(OrderWrapper other) {
            // Lower priority number first (1 < 2)
            if (this.order.getPriority() != other.order.getPriority()) {
                return Integer.compare(this.order.getPriority(), other.order.getPriority());
            }
            // Then earlier time first
            return Long.compare(this.order.getOrderTime(), other.order.getOrderTime());
        }
    }

    private final MyHashMap<String, DeliveryOrder> ordersById;
    private final MinHeap<OrderWrapper> pendingOrders;
    private final MyLinkedList<DeliveryOrder> allOrders;

    public OrderStore() {
        this.ordersById = new MyHashMap<>();
        // Capacity estimate
        this.pendingOrders = new MinHeap<>(1000);
        this.allOrders = new MyLinkedList<>();
    }

    /**
     * Add a new order.
     */
    public void addOrder(DeliveryOrder order) {
        ordersById.put(order.getOrderId(), order);
        if (order.getStatus() == OrderStatus.PENDING) {
            pendingOrders.insert(new OrderWrapper(order));
        }
        allOrders.addLast(order);
    }

    /**
     * Get order by ID.
     */
    public DeliveryOrder getOrderById(String orderId) {
        return ordersById.get(orderId);
    }

    /**
     * Get next pending order (lazy deletion).
     */
    public DeliveryOrder getNextPendingOrder() {
        // Can't peek easily with MinHeap custom impl if we need to loop?
        // Actually MinHeap has extractMin (poll).
        // We need peek? Or we just extract and put back if not valid?
        // MinHeap usually supports peek (getMin). Let's check MinHeap impl.
        // It currently only has extractMin. Let's rely on extracting and re-inserting
        // if valid match found
        // OR better: since we are "lazy deleting", we extract. If status != pending, we
        // discard (it was processed).
        // If status == pending, we return it... but wait, getNext implies "view" or
        // "fetch"?
        // Usually "get next" in this context implies "fetch for assignment".

        // Actually, let's look at usage.
        // If we want to find one without removing, we assume it stays in heap?
        // But the heap is for "pending" orders. If we return it, we might assign it
        // immediately.

        // Let's implement a "poll" equivalent.
        while (!pendingOrders.isEmpty()) {
            OrderWrapper wrapper = pendingOrders.extractMin();
            if (wrapper == null)
                break;

            DeliveryOrder order = wrapper.order;
            if (order.getStatus() == OrderStatus.PENDING) {
                // We found a valid one!
                // Since this is "getNext" (peek/poll behavior depending on semantics),
                // If the caller intends to assign it, we are good.
                // If they just want to look, we effectively removed it from "pending heap".
                // We can re-insert if needed, but usually "next pending" is for consumption.
                // Let's assume consumption or we re-insert.
                // Let's Re-insert it so we don't lose it if not used?
                // BUT: if we re-insert, we might get infinite loop if we keep peeking.
                // For this project, let's assume "getNext" consumes it from the priority queue.
                return order;
            }
        }
        return null;
    }

    public MyLinkedList<DeliveryOrder> getAllOrders() {
        return allOrders;
    }

    public MyLinkedList<DeliveryOrder> getOrdersByStatus(OrderStatus status) {
        MyLinkedList<DeliveryOrder> result = new MyLinkedList<>();
        MyIterator<DeliveryOrder> iter = allOrders.iterator();
        while (iter.hasNext()) {
            DeliveryOrder order = iter.next();
            if (order.getStatus() == status) {
                result.addLast(order);
            }
        }
        return result;
    }

    public MyLinkedList<DeliveryOrder> searchByStudentName(String name) {
        MyLinkedList<DeliveryOrder> result = new MyLinkedList<>();
        String searchLower = name.toLowerCase();
        MyIterator<DeliveryOrder> iter = allOrders.iterator();
        while (iter.hasNext()) {
            DeliveryOrder order = iter.next();
            if (order.getStudentName().toLowerCase().contains(searchLower)) {
                result.addLast(order);
            }
        }
        return result;
    }

    public boolean hasOrder(String orderId) {
        return ordersById.containsKey(orderId);
    }

    public int getOrderCount() {
        return ordersById.size();
    }
}
