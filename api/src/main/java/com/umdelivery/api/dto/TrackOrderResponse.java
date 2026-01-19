package com.umdelivery.api.dto;

import java.util.List;

/**
 * Response DTO for GET /orders/{id}/track
 * Single source of truth for frontend contract.
 * 
 * Contract: Coordinates are NULL when not available (not 0.0).
 * Frontend should show "Location pending" when null.
 */
public class TrackOrderResponse {

    private String orderId;
    private String status;
    private String description;
    private Boolean requiresCare;
    private Integer priority;

    // Nullable coordinates - null means "not available"
    private Coordinates pickupCoords;
    private Coordinates deliveryCoords;
    private Coordinates driverLocation;

    private List<Coordinates> routePath;
    private String lastUpdate;

    // Inner class for coordinates
    public static class Coordinates {
        private Double lat;
        private Double lng;

        public Coordinates() {
        }

        public Coordinates(Double lat, Double lng) {
            this.lat = lat;
            this.lng = lng;
        }

        public Double getLat() {
            return lat;
        }

        public void setLat(Double lat) {
            this.lat = lat;
        }

        public Double getLng() {
            return lng;
        }

        public void setLng(Double lng) {
            this.lng = lng;
        }
    }

    // Getters and Setters
    public String getOrderId() {
        return orderId;
    }

    public void setOrderId(String orderId) {
        this.orderId = orderId;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public Boolean getRequiresCare() {
        return requiresCare;
    }

    public void setRequiresCare(Boolean requiresCare) {
        this.requiresCare = requiresCare;
    }

    public Integer getPriority() {
        return priority;
    }

    public void setPriority(Integer priority) {
        this.priority = priority;
    }

    public Coordinates getPickupCoords() {
        return pickupCoords;
    }

    public void setPickupCoords(Coordinates pickupCoords) {
        this.pickupCoords = pickupCoords;
    }

    public Coordinates getDeliveryCoords() {
        return deliveryCoords;
    }

    public void setDeliveryCoords(Coordinates deliveryCoords) {
        this.deliveryCoords = deliveryCoords;
    }

    public Coordinates getDriverLocation() {
        return driverLocation;
    }

    public void setDriverLocation(Coordinates driverLocation) {
        this.driverLocation = driverLocation;
    }

    public List<Coordinates> getRoutePath() {
        return routePath;
    }

    public void setRoutePath(List<Coordinates> routePath) {
        this.routePath = routePath;
    }

    public String getLastUpdate() {
        return lastUpdate;
    }

    public void setLastUpdate(String lastUpdate) {
        this.lastUpdate = lastUpdate;
    }
}
