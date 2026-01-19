package com.umdelivery.api.integration;

import com.umdelivery.api.entity.LocationEntity;
import com.umdelivery.api.entity.OrderEntity;
import com.umdelivery.api.repository.LocationRepository;
import com.umdelivery.api.repository.OrderRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.hamcrest.Matchers.*;

/**
 * Security tests for BidController.
 * CRITICAL: Tests that legacy orders (null sender) do NOT cause 500 NPE.
 */
public class BidControllerSecurityTest extends BaseIntegrationTest {

    @Autowired
    private OrderRepository orderRepository;

    @Autowired
    private LocationRepository locationRepository;

    /**
     * TEST: /bids/order/{id} with legacy order (null sender) does NOT cause 500
     * Should return 403, not 500 NPE.
     */
    @Test
    void getBidsForOrder_shouldNotNPEOnLegacyOrder() throws Exception {
        // Create a regular user
        String userToken = createTestUser("biduser@test.com", "STUDENT");

        // Create locations
        LocationEntity pickup = getOrCreateLocation("BID-PICKUP");
        LocationEntity delivery = getOrCreateLocation("BID-DELIVERY");

        // Create legacy order (null sender)
        OrderEntity legacyOrder = new OrderEntity();
        legacyOrder.setOrderCode("ORD-BID-LEGACY");
        legacyOrder.setStudentName("Legacy");
        legacyOrder.setPriority(1);
        legacyOrder.setStatus("pending");
        legacyOrder.setSender(null); // LEGACY - causes NPE if not handled
        legacyOrder.setPickupLocation(pickup);
        legacyOrder.setDeliveryLocation(delivery);
        orderRepository.save(legacyOrder);

        // Non-admin tries to get bids for legacy order
        // MUST NOT return 500, MUST return 403
        mockMvc.perform(get("/bids/order/{id}", legacyOrder.getId())
                .header("Authorization", "Bearer " + userToken)
                .contentType(MediaType.APPLICATION_JSON))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.error", containsString("Legacy order")));
    }

    /**
     * TEST: Admin can access bids for legacy orders
     */
    @Test
    void getBidsForOrder_adminCanAccessLegacyOrder() throws Exception {
        String adminToken = createTestUser("bidadmin@test.com", "ADMIN");

        LocationEntity pickup = getOrCreateLocation("BID-ADMIN-PICKUP");
        LocationEntity delivery = getOrCreateLocation("BID-ADMIN-DELIVERY");

        OrderEntity legacyOrder = new OrderEntity();
        legacyOrder.setOrderCode("ORD-BID-ADMIN");
        legacyOrder.setStudentName("Legacy");
        legacyOrder.setPriority(1);
        legacyOrder.setStatus("pending");
        legacyOrder.setSender(null);
        legacyOrder.setPickupLocation(pickup);
        legacyOrder.setDeliveryLocation(delivery);
        orderRepository.save(legacyOrder);

        // Admin can access
        mockMvc.perform(get("/bids/order/{id}", legacyOrder.getId())
                .header("Authorization", "Bearer " + adminToken)
                .contentType(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk());
    }

    private LocationEntity getOrCreateLocation(String code) {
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
}
