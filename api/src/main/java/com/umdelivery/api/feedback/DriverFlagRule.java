package com.umdelivery.api.feedback;

import java.util.List;
import java.util.Optional;

/**
 * Rule of UC5.4 "Flag low-rated drivers".
 *
 * A driver is flagged when, in the review window, the driver has at least
 * MIN_RATINGS ratings from senders and the average is below WARNING_BELOW.
 * The flag is CRITICAL when the average is below CRITICAL_BELOW.
 */
public final class DriverFlagRule {

    public static final int MIN_RATINGS = 3;
    public static final double WARNING_BELOW = 3.0;
    public static final double CRITICAL_BELOW = 2.0;

    public enum Severity { WARNING, CRITICAL }

    public record Flag(double average, int ratingCount, Severity severity) {
    }

    private DriverFlagRule() {
    }

    /**
     * @param ratings star values (1 to 5) given to one driver inside the window
     * @return a flag, or empty when the driver is not flagged
     */
    public static Optional<Flag> evaluate(List<Integer> ratings) {
        if (ratings == null || ratings.size() < MIN_RATINGS) {
            return Optional.empty();
        }
        double sum = 0;
        for (Integer r : ratings) {
            if (r == null || r < 1 || r > 5) {
                throw new IllegalArgumentException("Rating must be between 1 and 5");
            }
            sum += r;
        }
        double average = Math.round(sum / ratings.size() * 100.0) / 100.0;
        if (average >= WARNING_BELOW) {
            return Optional.empty();
        }
        Severity severity = average < CRITICAL_BELOW ? Severity.CRITICAL : Severity.WARNING;
        return Optional.of(new Flag(average, ratings.size(), severity));
    }
}
