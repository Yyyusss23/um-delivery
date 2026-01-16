package com.umdelivery.core.model;

/**
 * Represents a delivery order in the system.
 * 
 * Priority: 1 = urgent (highest priority), 2 = normal
 * Orders with lower priority number are processed first.
 * If priorities are equal, earlier orderTime is processed first.
 */
public class DeliveryOrder {
    private final String orderId;
    private final String studentName;
    private final String pickupLocation;
    private final String deliveryLocation;
    private final long orderTime; // Timestamp or sequence number
    private final int priority; // 1 = urgent, 2 = normal
    private OrderStatus status;
    private String assignedDriverId; // Driver assigned to this order

    public DeliveryOrder(String orderId, String studentName, String pickupLocation,
            String deliveryLocation, long orderTime, int priority) {
        this.orderId = orderId;
        this.studentName = studentName;
        this.pickupLocation = pickupLocation;
        this.deliveryLocation = deliveryLocation;
        this.orderTime = orderTime;
        this.priority = priority;
        this.status = OrderStatus.PENDING;
        this.assignedDriverId = null;
    }

    // Getters
    public String getOrderId() {
        return orderId;
    }

    public String getStudentName() {
        return studentName;
    }

    public String getPickupLocation() {
        return pickupLocation;
    }

    public String getDeliveryLocation() {
        return deliveryLocation;
    }

    public long getOrderTime() {
        return orderTime;
    }

    public int getPriority() {
        return priority;
    }

    public OrderStatus getStatus() {
        return status;
    }

    public String getAssignedDriverId() {
        return assignedDriverId;
    }

    // Setters
    public void setStatus(OrderStatus status) {
        this.status = status;
    }

    public void setAssignedDriverId(String driverId) {
        this.assignedDriverId = driverId;
    }

    @Override
    public String toString() {
        return String.format("Order[%s] %s: %s -> %s | Priority: %d | Status: %s | Driver: %s",
                orderId, studentName, pickupLocation, deliveryLocation,
                priority, status, assignedDriverId == null ? "N/A" : assignedDriverId);
    }
}
