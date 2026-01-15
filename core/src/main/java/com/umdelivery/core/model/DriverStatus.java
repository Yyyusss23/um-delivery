package com.umdelivery.core.model;

/**
 * Driver status enum.
 */
public enum DriverStatus {
    AVAILABLE, // Free to take orders
    BUSY, // Delivering but might have capacity
    OFFLINE,
    DELIVERING // Currently delivering an order (legacy/transition status, can merge with BUSY)
}
