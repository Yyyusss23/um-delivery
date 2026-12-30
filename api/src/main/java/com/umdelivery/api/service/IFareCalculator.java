package com.umdelivery.api.service;

import java.math.BigDecimal;

public interface IFareCalculator {
    BigDecimal calculateFare(String pickupCode, String deliveryCode);
}