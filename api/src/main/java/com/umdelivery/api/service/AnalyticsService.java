package com.umdelivery.api.service;

import com.umdelivery.api.entity.DriverEntity;
import com.umdelivery.api.entity.LocationEntity;
import com.umdelivery.api.entity.OrderEntity;
import com.umdelivery.api.entity.RatingEntity;
import com.umdelivery.api.feedback.DemandForecaster;
import com.umdelivery.api.feedback.DemandForecaster.HourForecast;
import com.umdelivery.api.feedback.DemandForecaster.OrderSample;
import com.umdelivery.api.feedback.DriverFlagRule;
import com.umdelivery.api.repository.OrderRepository;
import com.umdelivery.api.repository.RatingRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * Module 5 analytics: UC5.4 (flag low-rated drivers) and UC5.5 (forecast demand).
 * The calculations are done by plain Java classes in com.umdelivery.api.feedback;
 * this service only loads the data and hands it over.
 */
@Service
public class AnalyticsService {

    public static final ZoneId CAMPUS_ZONE = ZoneId.of("Asia/Kuala_Lumpur");

    public record FlaggedDriver(UUID driverId, String driverCode, String driverName,
            double averageRating, int ratingCount, String severity) {
    }

    private final RatingRepository ratingRepository;
    private final OrderRepository orderRepository;

    public AnalyticsService(RatingRepository ratingRepository, OrderRepository orderRepository) {
        this.ratingRepository = ratingRepository;
        this.orderRepository = orderRepository;
    }

    /** Drivers whose sender ratings in the last {@code days} days are low. Worst first. */
    @Transactional(readOnly = true)
    public List<FlaggedDriver> flaggedDrivers(int days) {
        LocalDateTime since = LocalDateTime.now().minusDays(days);
        List<RatingEntity> ratings = ratingRepository.findSenderRatingsSince(since);

        Map<UUID, List<Integer>> byDriver = new LinkedHashMap<>();
        Map<UUID, DriverEntity> drivers = new LinkedHashMap<>();
        for (RatingEntity r : ratings) {
            DriverEntity d = r.getOrder().getAssignedDriver();
            byDriver.computeIfAbsent(d.getId(), k -> new ArrayList<>()).add(r.getRating());
            drivers.putIfAbsent(d.getId(), d);
        }

        List<FlaggedDriver> result = new ArrayList<>();
        byDriver.forEach((driverId, values) -> DriverFlagRule.evaluate(values).ifPresent(flag -> {
            DriverEntity d = drivers.get(driverId);
            result.add(new FlaggedDriver(driverId, d.getDriverCode(), d.getUser().getFullName(),
                    flag.average(), flag.ratingCount(), flag.severity().name()));
        }));
        result.sort(Comparator.comparingDouble(FlaggedDriver::averageRating));
        return result;
    }

    /** Expected orders per pickup location and hour of day, from the last {@code days} days. */
    @Transactional(readOnly = true)
    public List<HourForecast> demandForecast(int days, int limit) {
        Instant now = Instant.now();
        OffsetDateTime since = now.atZone(CAMPUS_ZONE).toLocalDate().minusDays(days - 1L)
                .atStartOfDay(CAMPUS_ZONE).toOffsetDateTime();

        List<OrderSample> samples = new ArrayList<>();
        for (OrderEntity o : orderRepository.findCreatedSinceWithPickup(since)) {
            LocationEntity loc = o.getPickupLocation();
            if (loc != null && o.getCreatedAt() != null) {
                samples.add(new OrderSample(loc.getId(), loc.getName(), o.getCreatedAt().toInstant()));
            }
        }
        List<HourForecast> rows = DemandForecaster.forecast(samples, now, days, CAMPUS_ZONE);
        return rows.size() > limit ? rows.subList(0, limit) : rows;
    }
}
