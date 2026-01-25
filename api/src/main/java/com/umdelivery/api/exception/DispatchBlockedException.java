package com.umdelivery.api.exception;

/**
 * Exception thrown when a dispatch action is blocked by business rules.
 * e.g. Driver has reached maximum active orders.
 */
public class DispatchBlockedException extends RuntimeException {

    private final String reason;
    private final int value;
    private final int limit;

    public DispatchBlockedException(String message, String reason, int value, int limit) {
        super(message);
        this.reason = reason;
        this.value = value;
        this.limit = limit;
    }

    public String getReason() {
        return reason;
    }

    public int getValue() {
        return value;
    }

    public int getLimit() {
        return limit;
    }
}
