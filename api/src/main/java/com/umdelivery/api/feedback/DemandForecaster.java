package com.umdelivery.api.feedback;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

/**
 * Method of UC5.5 "Forecast demand by location and hour".
 *
 * For each pickup location and each hour of the day, the forecast is the average
 * number of orders placed in that hour during the last windowDays days (days
 * without an order count as zero). An hour is marked as a peak when its forecast
 * is at least 1.5 times the location's average hourly forecast and is at least 1.
 */
public final class DemandForecaster {

    public static final double PEAK_FACTOR = 1.5;

    public record OrderSample(UUID locationId, String locationName, Instant createdAt) {
    }

    public record HourForecast(UUID locationId, String locationName, int hour, double expectedOrders, boolean peak) {
    }

    private DemandForecaster() {
    }

    /**
     * @param samples    orders in the window (orders outside the window are ignored)
     * @param now        end of the window
     * @param windowDays number of whole days to look back, 1 or more
     * @param zone       time zone used to decide the hour of the day
     * @return forecast rows for every location that appears in the samples, 24 rows each,
     *         sorted by expected orders (high to low), then by location name and hour
     */
    public static List<HourForecast> forecast(List<OrderSample> samples, Instant now, int windowDays, ZoneId zone) {
        if (windowDays < 1) {
            throw new IllegalArgumentException("windowDays must be at least 1");
        }
        ZonedDateTime end = now.atZone(zone);
        LocalDate firstDay = end.toLocalDate().minusDays(windowDays - 1L);
        Instant windowStart = firstDay.atStartOfDay(zone).toInstant();

        Map<UUID, String> names = new HashMap<>();
        Map<UUID, int[]> counts = new HashMap<>();
        Set<UUID> seen = new HashSet<>();
        for (OrderSample s : samples) {
            if (s.createdAt() == null || s.locationId() == null) {
                continue;
            }
            if (s.createdAt().isBefore(windowStart) || s.createdAt().isAfter(now)) {
                continue;
            }
            seen.add(s.locationId());
            names.putIfAbsent(s.locationId(), s.locationName());
            int hour = s.createdAt().atZone(zone).getHour();
            counts.computeIfAbsent(s.locationId(), k -> new int[24])[hour]++;
        }

        List<HourForecast> rows = new ArrayList<>();
        for (UUID id : seen) {
            int[] perHour = counts.get(id);
            double[] expected = new double[24];
            double total = 0;
            for (int h = 0; h < 24; h++) {
                expected[h] = Math.round(perHour[h] * 100.0 / windowDays) / 100.0;
                total += perHour[h] / (double) windowDays;
            }
            double mean = total / 24.0;
            for (int h = 0; h < 24; h++) {
                boolean peak = expected[h] >= 1.0 && expected[h] >= PEAK_FACTOR * mean;
                rows.add(new HourForecast(id, names.get(id), h, expected[h], peak));
            }
        }
        rows.sort(Comparator.comparingDouble(HourForecast::expectedOrders).reversed()
                .thenComparing(HourForecast::locationName, Comparator.nullsLast(Comparator.naturalOrder()))
                .thenComparingInt(HourForecast::hour));
        return rows;
    }
}
