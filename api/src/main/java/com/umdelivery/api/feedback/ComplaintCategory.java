package com.umdelivery.api.feedback;

/**
 * Reason a user gives when filing a complaint about a delivery (UC5.3).
 * Plain Java, no framework dependency.
 */
public enum ComplaintCategory {
    LATE_DELIVERY(Priority.MEDIUM),
    DAMAGED_ITEM(Priority.HIGH),
    RUDE_BEHAVIOUR(Priority.HIGH),
    WRONG_ITEM(Priority.MEDIUM),
    OTHER(Priority.LOW);

    public enum Priority { LOW, MEDIUM, HIGH }

    private final Priority defaultPriority;

    ComplaintCategory(Priority defaultPriority) {
        this.defaultPriority = defaultPriority;
    }

    public Priority defaultPriority() {
        return defaultPriority;
    }

    /** Parses a category name, ignoring case. Throws IllegalArgumentException when unknown or blank. */
    public static ComplaintCategory parse(String value) {
        if (value == null || value.isBlank()) {
            throw new IllegalArgumentException("Complaint category is required");
        }
        try {
            return valueOf(value.trim().toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new IllegalArgumentException("Unknown complaint category: " + value);
        }
    }
}
