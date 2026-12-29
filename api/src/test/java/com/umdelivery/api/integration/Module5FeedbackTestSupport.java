package com.umdelivery.api.integration;

import com.umdelivery.api.entity.LocationEntity;
import com.umdelivery.api.entity.OrderEntity;
import com.umdelivery.api.entity.UserEntity;
import com.umdelivery.api.repository.LocationRepository;
import com.umdelivery.api.repository.OrderRepository;
import org.springframework.beans.factory.annotation.Autowired;

/** Shared helpers for the Module 5 integration tests. */
abstract class Module5FeedbackTestSupport extends BaseIntegrationTest {

    @Autowired
    protected OrderRepository orderRepository;

    @Autowired
    protected LocationRepository locationRepository;

    protected LocationEntity location(String code) {
        return locationRepository.findByCode(code).orElseGet(() -> {
            LocationEntity loc = new LocationEntity();
            loc.setCode(code);
            loc.setName(code);
            loc.setType("building");
            loc.setLatitude(3.12);
            loc.setLongitude(101.65);
            return locationRepository.save(loc);
        });
    }

    protected OrderEntity order(String code, UserEntity sender, String status, String pickupCode) {
        OrderEntity o = new OrderEntity();
        o.setOrderCode(code);
        o.setStudentName("Student");
        o.setPriority(2);
        o.setStatus(status);
        o.setSender(sender);
        o.setPickupLocation(location(pickupCode));
        o.setDeliveryLocation(location(pickupCode + "-DROP"));
        return orderRepository.save(o);
    }
}
