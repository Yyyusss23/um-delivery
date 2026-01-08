package com.umdelivery.core.model;

/**
 * Represents a delivery rider in the system.
 */
public class Rider {
    private final String riderId;
    private final String name;
    private String currentLocation;
    private RiderStatus status;

    public Rider(String riderId, String name, String currentLocation) {
        this.riderId = riderId;
        this.name = name;
        this.currentLocation = currentLocation;
        this.status = RiderStatus.AVAILABLE;
    }

    // Getters
    public String getRiderId() {
        return riderId;
    }

    public String getName() {
        return name;
    }

    public String getCurrentLocation() {
        return currentLocation;
    }

    public RiderStatus getStatus() {
        return status;
    }

    // Setters
    public void setCurrentLocation(String location) {
        this.currentLocation = location;
    }

    public void setStatus(RiderStatus status) {
        this.status = status;
    }

    @Override
    public String toString() {
        return String.format("Rider[%s] %s | Location: %s | Status: %s",
                riderId, name, currentLocation, status);
    }
}
