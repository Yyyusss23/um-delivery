package com.umdelivery.api.feedback;

import java.util.EnumSet;
import java.util.Set;

/**
 * Life cycle of a complaint ticket (UC5.3).
 *
 * OPEN -> IN_REVIEW -> RESOLVED or REJECTED. An OPEN ticket may also be closed
 * directly. RESOLVED and REJECTED are final.
 */
public enum ComplaintStatus {
    OPEN, IN_REVIEW, RESOLVED, REJECTED;

    public Set<ComplaintStatus> allowedNext() {
        switch (this) {
            case OPEN:
                return EnumSet.of(IN_REVIEW, RESOLVED, REJECTED);
            case IN_REVIEW:
                return EnumSet.of(RESOLVED, REJECTED);
            default:
                return EnumSet.noneOf(ComplaintStatus.class);
        }
    }

    public boolean canMoveTo(ComplaintStatus next) {
        return allowedNext().contains(next);
    }

    public boolean isFinal() {
        return allowedNext().isEmpty();
    }

    public static ComplaintStatus parse(String value) {
        if (value == null || value.isBlank()) {
            throw new IllegalArgumentException("Complaint status is required");
        }
        try {
            return valueOf(value.trim().toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new IllegalArgumentException("Unknown complaint status: " + value);
        }
    }
}
