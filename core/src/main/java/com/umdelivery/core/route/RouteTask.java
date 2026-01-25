package com.umdelivery.core.route;

/**
 * Represents a single task in a delivery route.
 * Either picking up an order or delivering it.
 */
public class RouteTask {
    public static final String TYPE_PICKUP = "PICKUP";
    public static final String TYPE_DELIVER = "DELIVER";

    private final String orderId;
    private final String type;
    private final String locationCode;

    public RouteTask(String orderId, String type, String locationCode) {
        this.orderId = orderId;
        this.type = type;
        this.locationCode = locationCode;
    }

    public String getOrderId() {
        return orderId;
    }

    public String getType() {
        return type;
    }

    public String getLocationCode() {
        return locationCode;
    }

    public boolean isPickup() {
        return TYPE_PICKUP.equals(type);
    }

    public boolean isDeliver() {
        return TYPE_DELIVER.equals(type);
    }

    @Override
    public String toString() {
        return type + "(" + orderId + " @ " + locationCode + ")";
    }
}
