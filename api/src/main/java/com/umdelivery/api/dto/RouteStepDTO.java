package com.umdelivery.api.dto;

/**
 * A single step in a route plan.
 */
public class RouteStepDTO {
    private String orderId;
    private String action; // "PICKUP" or "DELIVER"
    private String locationCode;
    private int distanceFromPrevM;
    private int hopFromPrev;
    private int estimatedTimeSec;

    public RouteStepDTO() {
    }

    public RouteStepDTO(String orderId, String action, String locationCode,
            int distanceFromPrevM, int hopFromPrev) {
        this.orderId = orderId;
        this.action = action;
        this.locationCode = locationCode;
        this.distanceFromPrevM = distanceFromPrevM;
        this.hopFromPrev = hopFromPrev;
        this.estimatedTimeSec = (int) Math.ceil(distanceFromPrevM / 1.4);
    }

    public String getOrderId() {
        return orderId;
    }

    public void setOrderId(String orderId) {
        this.orderId = orderId;
    }

    public String getAction() {
        return action;
    }

    public void setAction(String action) {
        this.action = action;
    }

    public String getLocationCode() {
        return locationCode;
    }

    public void setLocationCode(String locationCode) {
        this.locationCode = locationCode;
    }

    public int getDistanceFromPrevM() {
        return distanceFromPrevM;
    }

    public void setDistanceFromPrevM(int distanceFromPrevM) {
        this.distanceFromPrevM = distanceFromPrevM;
    }

    public int getHopFromPrev() {
        return hopFromPrev;
    }

    public void setHopFromPrev(int hopFromPrev) {
        this.hopFromPrev = hopFromPrev;
    }

    public int getEstimatedTimeSec() {
        return estimatedTimeSec;
    }

    public void setEstimatedTimeSec(int estimatedTimeSec) {
        this.estimatedTimeSec = estimatedTimeSec;
    }
}
