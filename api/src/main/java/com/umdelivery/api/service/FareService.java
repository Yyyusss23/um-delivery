package com.umdelivery.api.service;

import com.umdelivery.core.graph.PathResult;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;

@Service
public class FareService implements IFareCalculator {

    private static final BigDecimal BASE_FARE = new BigDecimal("2.00");
    private static final BigDecimal RATE_PER_KM = new BigDecimal("0.80");
    private static final BigDecimal METRES_PER_KM = new BigDecimal("1000");

    private final GraphRoutingService routingService;

    public FareService(GraphRoutingService routingService) {
        this.routingService = routingService;
    }

    @Override
    public BigDecimal calculateFare(String pickupCode, String deliveryCode) {
        PathResult route = routingService.findShortestDistancePath(pickupCode, deliveryCode);

        if (!route.isReachable()) {
            throw new IllegalStateException("Fare cannot be calculated for this route");
        }

        BigDecimal metres = BigDecimal.valueOf(route.getTotalDistance());
        BigDecimal distanceFare = metres.multiply(RATE_PER_KM).divide(METRES_PER_KM);

        return BASE_FARE.add(distanceFare).setScale(2, RoundingMode.HALF_UP);
    }
}