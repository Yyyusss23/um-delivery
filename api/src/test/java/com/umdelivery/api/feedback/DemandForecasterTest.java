package com.umdelivery.api.feedback;

import com.umdelivery.api.feedback.DemandForecaster.HourForecast;
import com.umdelivery.api.feedback.DemandForecaster.OrderSample;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;

class DemandForecasterTest {

    private static final ZoneId KL = ZoneId.of("Asia/Kuala_Lumpur");
    private static final UUID LIBRARY = UUID.fromString("00000000-0000-0000-0000-000000000001");
    private static final UUID CAFE = UUID.fromString("00000000-0000-0000-0000-000000000002");
    // Wednesday 30 Dec 2026, 20:00 in Kuala Lumpur
    private static final Instant NOW = ZonedDateTime.of(2026, 12, 30, 20, 0, 0, 0, KL).toInstant();

    private static OrderSample at(UUID loc, String name, int daysAgo, int hour) {
        Instant t = ZonedDateTime.of(2026, 12, 30, hour, 15, 0, 0, KL).minusDays(daysAgo).toInstant();
        return new OrderSample(loc, name, t);
    }

    private static HourForecast find(List<HourForecast> rows, UUID loc, int hour) {
        return rows.stream().filter(r -> r.locationId().equals(loc) && r.hour() == hour).findFirst().orElseThrow();
    }

    @Test
    void averageCountsDaysWithoutOrdersAsZero() {
        List<OrderSample> s = new ArrayList<>();
        // 12:xx on 2 of the 7 days, 3 orders and 1 order
        s.add(at(LIBRARY, "Library", 1, 12));
        s.add(at(LIBRARY, "Library", 1, 12));
        s.add(at(LIBRARY, "Library", 1, 12));
        s.add(at(LIBRARY, "Library", 3, 12));
        List<HourForecast> rows = DemandForecaster.forecast(s, NOW, 7, KL);
        assertEquals(24, rows.size());
        assertEquals(0.57, find(rows, LIBRARY, 12).expectedOrders());   // 4 / 7
        assertEquals(0.0, find(rows, LIBRARY, 9).expectedOrders());
    }

    @Test
    void peakHourIsMarked() {
        List<OrderSample> s = new ArrayList<>();
        for (int d = 0; d < 5; d++) {
            s.add(at(CAFE, "Cafe", d, 12));
            s.add(at(CAFE, "Cafe", d, 12));
        }
        s.add(at(CAFE, "Cafe", 2, 8));
        List<HourForecast> rows = DemandForecaster.forecast(s, NOW, 5, KL);
        assertTrue(find(rows, CAFE, 12).peak());
        assertEquals(2.0, find(rows, CAFE, 12).expectedOrders());
        assertFalse(find(rows, CAFE, 8).peak());   // 0.2 is below 1 order
    }

    @Test
    void ordersOutsideWindowAreIgnored() {
        List<OrderSample> s = List.of(
                at(LIBRARY, "Library", 10, 12),                                    // too old
                new OrderSample(LIBRARY, "Library", NOW.plusSeconds(3600)));       // in the future
        assertTrue(DemandForecaster.forecast(s, NOW, 7, KL).isEmpty());
    }

    @Test
    void resultIsSortedByExpectedOrders() {
        List<OrderSample> s = new ArrayList<>();
        s.add(at(LIBRARY, "Library", 0, 9));
        for (int d = 0; d < 3; d++) {
            s.add(at(CAFE, "Cafe", d, 13));
        }
        List<HourForecast> rows = DemandForecaster.forecast(s, NOW, 3, KL);
        assertEquals(CAFE, rows.get(0).locationId());
        assertEquals(13, rows.get(0).hour());
        assertEquals(1.0, rows.get(0).expectedOrders());
        assertEquals(LIBRARY, rows.get(1).locationId());
    }

    @Test
    void hourUsesTheGivenTimeZone() {
        Instant utc0415 = ZonedDateTime.of(2026, 12, 30, 12, 15, 0, 0, KL).toInstant(); // 04:15 UTC
        List<OrderSample> s = List.of(new OrderSample(LIBRARY, "Library", utc0415));
        assertEquals(1.0, find(DemandForecaster.forecast(s, NOW, 1, KL), LIBRARY, 12).expectedOrders());
        assertEquals(1.0, find(DemandForecaster.forecast(s, NOW, 1, ZoneId.of("UTC")), LIBRARY, 4).expectedOrders());
    }

    @Test
    void invalidWindowIsRejected() {
        assertThrows(IllegalArgumentException.class, () -> DemandForecaster.forecast(List.of(), NOW, 0, KL));
    }
}
