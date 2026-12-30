package com.umdelivery.api.feedback;

import org.junit.jupiter.api.Test;

import java.util.Arrays;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;

class DriverFlagRuleTest {

    @Test
    void tooFewRatingsAreNeverFlagged() {
        assertTrue(DriverFlagRule.evaluate(List.of(1, 1)).isEmpty());
        assertTrue(DriverFlagRule.evaluate(List.of()).isEmpty());
        assertTrue(DriverFlagRule.evaluate(null).isEmpty());
    }

    @Test
    void lowAverageGivesWarning() {
        Optional<DriverFlagRule.Flag> flag = DriverFlagRule.evaluate(List.of(2, 3, 3)); // 2.67
        assertTrue(flag.isPresent());
        assertEquals(DriverFlagRule.Severity.WARNING, flag.get().severity());
        assertEquals(2.67, flag.get().average());
        assertEquals(3, flag.get().ratingCount());
    }

    @Test
    void veryLowAverageGivesCritical() {
        Optional<DriverFlagRule.Flag> flag = DriverFlagRule.evaluate(List.of(1, 2, 2, 1)); // 1.5
        assertEquals(DriverFlagRule.Severity.CRITICAL, flag.orElseThrow().severity());
    }

    @Test
    void boundaryValues() {
        assertTrue(DriverFlagRule.evaluate(List.of(3, 3, 3)).isEmpty());                 // exactly 3.0 is fine
        assertEquals(DriverFlagRule.Severity.WARNING,
                DriverFlagRule.evaluate(List.of(2, 2, 2)).orElseThrow().severity());      // exactly 2.0 is a warning
        assertEquals(DriverFlagRule.Severity.CRITICAL,
                DriverFlagRule.evaluate(List.of(2, 2, 1)).orElseThrow().severity());      // 1.67
    }

    @Test
    void goodDriverIsNotFlagged() {
        assertTrue(DriverFlagRule.evaluate(List.of(5, 4, 5, 4)).isEmpty());
    }

    @Test
    void invalidStarValueIsRejected() {
        assertThrows(IllegalArgumentException.class, () -> DriverFlagRule.evaluate(List.of(1, 2, 6)));
        assertThrows(IllegalArgumentException.class, () -> DriverFlagRule.evaluate(Arrays.asList(1, 2, null)));
    }
}
