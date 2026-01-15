package com.umdelivery.core.model;

/**
 * Represents a delivery driver in the system.
 */
public class Driver {
    private String driverId;
    private String name;
    private DriverStatus status;
    private String persistenceId; // Database UUID
    private double latitude;
    private double longitude;

    private String currentLocationNode; // Graph node name for routing

    // New fields for capacity logic
    private int maxCapacity = 1;
    private int currentLoad = 0;
    private String vehicleType = "motorcycle";

    public Driver(String driverId, String name, double lat, double lon) {
        this.driverId = driverId;
        this.name = name;
        this.latitude = lat;
        this.longitude = lon;
        this.status = DriverStatus.OFFLINE;
    }

    // Constructor for App/Graph usage where node name is known
    public Driver(String driverId, String name, String locationNode) {
        this.driverId = driverId;
        this.name = name;
        this.currentLocationNode = locationNode;
        this.status = DriverStatus.OFFLINE;
        // Default lat/lon to 0 or we need a lookup.
        // For console App, lat/lon might not be critical or we can set later.
    }

    public String getDriverId() {
        return driverId;
    }

    public String getName() {
        return name;
    }

    public DriverStatus getStatus() {
        return status;
    }

    public void setStatus(DriverStatus status) {
        this.status = status;
    }

    public double getLatitude() {
        return latitude;
    }

    public double getLongitude() {
        return longitude;
    }

    public void updateLocation(double lat, double lon) {
        this.latitude = lat;
        this.longitude = lon;
    }

    public String getCurrentLocationNode() {
        return currentLocationNode;
    }

    public void setCurrentLocationNode(String currentLocationNode) {
        this.currentLocationNode = currentLocationNode;
    }

    public String getPersistenceId() {
        return persistenceId;
    }

    public void setPersistenceId(String persistenceId) {
        this.persistenceId = persistenceId;
    }

    public int getMaxCapacity() {
        return maxCapacity;
    }

    public void setMaxCapacity(int maxCapacity) {
        this.maxCapacity = maxCapacity;
    }

    public int getCurrentLoad() {
        return currentLoad;
    }

    public void setCurrentLoad(int currentLoad) {
        this.currentLoad = currentLoad;
    }

    public void incrementLoad() {
        this.currentLoad++;
    }

    public void decrementLoad() {
        if (this.currentLoad > 0)
            this.currentLoad--;
    }

    public String getVehicleType() {
        return vehicleType;
    }

    public void setVehicleType(String vehicleType) {
        this.vehicleType = vehicleType;
    }

    public boolean hasCapacity() {
        return currentLoad < maxCapacity;
    }

    @Override
    public String toString() {
        return String.format("Driver[%s] %s | Location: %s | Status: %s",
                driverId, name, latitude + "," + longitude, status);
    }
}
