package com.umdelivery.api.feedback;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class ComplaintRulesTest {

    @Test
    void descriptionIsTrimmedAndAccepted() {
        assertEquals("Driver arrived 40 minutes late", ComplaintRules.validateDescription("  Driver arrived 40 minutes late  "));
    }

    @Test
    void emptyOrNullDescriptionIsRejected() {
        assertThrows(IllegalArgumentException.class, () -> ComplaintRules.validateDescription(null));
        assertThrows(IllegalArgumentException.class, () -> ComplaintRules.validateDescription("    "));
    }

    @Test
    void descriptionLengthBoundaries() {
        assertThrows(IllegalArgumentException.class, () -> ComplaintRules.validateDescription("123456789"));
        assertEquals(10, ComplaintRules.validateDescription("1234567890").length());
        assertEquals(1000, ComplaintRules.validateDescription("x".repeat(1000)).length());
        assertThrows(IllegalArgumentException.class, () -> ComplaintRules.validateDescription("x".repeat(1001)));
    }

    @Test
    void allowedTransitions() {
        assertDoesNotThrow(() -> ComplaintRules.validateTransition(ComplaintStatus.OPEN, ComplaintStatus.IN_REVIEW, null));
        assertDoesNotThrow(() -> ComplaintRules.validateTransition(ComplaintStatus.IN_REVIEW, ComplaintStatus.RESOLVED, "Refunded the fee"));
        assertDoesNotThrow(() -> ComplaintRules.validateTransition(ComplaintStatus.OPEN, ComplaintStatus.REJECTED, "Not our driver"));
    }

    @Test
    void finalStatusesCannotChange() {
        assertThrows(IllegalStateException.class,
                () -> ComplaintRules.validateTransition(ComplaintStatus.RESOLVED, ComplaintStatus.OPEN, "note note"));
        assertThrows(IllegalStateException.class,
                () -> ComplaintRules.validateTransition(ComplaintStatus.REJECTED, ComplaintStatus.IN_REVIEW, "note note"));
        assertTrue(ComplaintStatus.RESOLVED.isFinal());
        assertFalse(ComplaintStatus.IN_REVIEW.isFinal());
    }

    @Test
    void cannotGoBackwards() {
        assertThrows(IllegalStateException.class,
                () -> ComplaintRules.validateTransition(ComplaintStatus.IN_REVIEW, ComplaintStatus.OPEN, null));
        assertThrows(IllegalStateException.class,
                () -> ComplaintRules.validateTransition(ComplaintStatus.OPEN, ComplaintStatus.OPEN, null));
    }

    @Test
    void closingNeedsResolutionNote() {
        assertThrows(IllegalArgumentException.class,
                () -> ComplaintRules.validateTransition(ComplaintStatus.IN_REVIEW, ComplaintStatus.RESOLVED, null));
        assertThrows(IllegalArgumentException.class,
                () -> ComplaintRules.validateTransition(ComplaintStatus.IN_REVIEW, ComplaintStatus.REJECTED, "ok"));
    }

    @Test
    void categoryParsingAndPriority() {
        assertEquals(ComplaintCategory.DAMAGED_ITEM, ComplaintCategory.parse(" damaged_item "));
        assertEquals(ComplaintCategory.Priority.HIGH, ComplaintCategory.DAMAGED_ITEM.defaultPriority());
        assertEquals(ComplaintCategory.Priority.LOW, ComplaintCategory.OTHER.defaultPriority());
        assertThrows(IllegalArgumentException.class, () -> ComplaintCategory.parse("loud music"));
        assertThrows(IllegalArgumentException.class, () -> ComplaintCategory.parse(null));
    }

    @Test
    void statusParsing() {
        assertEquals(ComplaintStatus.IN_REVIEW, ComplaintStatus.parse("in_review"));
        assertThrows(IllegalArgumentException.class, () -> ComplaintStatus.parse("done"));
    }
}
