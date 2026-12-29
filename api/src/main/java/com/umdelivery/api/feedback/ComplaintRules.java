package com.umdelivery.api.feedback;

/**
 * Business rules of UC5.3 "File and resolve complaint tickets".
 * Kept free of Spring and JPA so that they can be unit tested on their own.
 */
public final class ComplaintRules {

    public static final int MIN_DESCRIPTION = 10;
    public static final int MAX_DESCRIPTION = 1000;
    public static final int MIN_RESOLUTION_NOTE = 5;

    private ComplaintRules() {
    }

    /** Returns the trimmed description or throws IllegalArgumentException with a user-facing message. */
    public static String validateDescription(String description) {
        if (description == null || description.isBlank()) {
            throw new IllegalArgumentException("Description is required");
        }
        String text = description.trim();
        if (text.length() < MIN_DESCRIPTION) {
            throw new IllegalArgumentException("Description must be at least " + MIN_DESCRIPTION + " characters");
        }
        if (text.length() > MAX_DESCRIPTION) {
            throw new IllegalArgumentException("Description must be at most " + MAX_DESCRIPTION + " characters");
        }
        return text;
    }

    /**
     * Checks a status change. Throws IllegalStateException when the move is not allowed
     * and IllegalArgumentException when a closing status has no resolution note.
     */
    public static void validateTransition(ComplaintStatus current, ComplaintStatus next, String resolutionNote) {
        if (current == null || next == null) {
            throw new IllegalArgumentException("Status is required");
        }
        if (!current.canMoveTo(next)) {
            throw new IllegalStateException("Cannot change a complaint from " + current + " to " + next);
        }
        boolean closing = next == ComplaintStatus.RESOLVED || next == ComplaintStatus.REJECTED;
        if (closing && (resolutionNote == null || resolutionNote.trim().length() < MIN_RESOLUTION_NOTE)) {
            throw new IllegalArgumentException(
                    "A resolution note of at least " + MIN_RESOLUTION_NOTE + " characters is required");
        }
    }
}
