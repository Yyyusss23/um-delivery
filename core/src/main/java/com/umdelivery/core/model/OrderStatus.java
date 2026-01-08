package com.umdelivery.core.model;

/**
 * Order status enumeration.
 * Represents the lifecycle of a delivery order.
 */
public enum OrderStatus {
    PENDING,      // Order created, waiting to be assigned
    ASSIGNED,     // Order assigned to a rider
    DELIVERING,   // Rider is on the way
    DELIVERED,    // Order successfully delivered
    CANCELLED     // Order was cancelled
}
