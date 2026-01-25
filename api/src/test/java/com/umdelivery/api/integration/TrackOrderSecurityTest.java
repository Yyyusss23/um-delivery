package com.umdelivery.api.integration;

import com.umdelivery.api.entity.LocationEntity;
import com.umdelivery.api.entity.OrderEntity;
import com.umdelivery.api.entity.UserEntity;
import com.umdelivery.api.repository.LocationRepository;
import com.umdelivery.api.repository.OrderRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;

import java.util.UUID;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.hamcrest.Matchers.*;

/**
 * Security tests for trackOrder endpoint.
 * These tests lock in the security invariant:
 * "Legacy orders (null sender) must never be accessible to non-admins across
 * any endpoint."
 */
public class TrackOrderSecurityTest extends BaseIntegrationTest {

    @Autowired
    private OrderRepository orderRepository;

    @Autowired
    private LocationRepository locationRepository;

    /**
     * TEST 1: trackOrder denies access to non-owner
     * User A cannot track User B's order.
     */
    @Test
    void trackOrder_shouldDenyNonOwner() throws Exception {
        // Create User A (the attacker)
        String attackerToken = createTestUser("attacker@test.com", "STUDENT").token;

        // Create User B (the victim) and their order
        String victimEmail = "victim@test.com";
        UserEntity victim = new UserEntity();
        victim.setFullName("Victim User");
        victim.setEmail(victimEmail);
        victim.setPasswordHash(passwordEncoder.encode("password"));
        victim.setRole("STUDENT");
        userRepository.save(victim);

        // Create locations for the order
        LocationEntity pickup = getOrCreateLocation("TEST-PICKUP");
        LocationEntity delivery = getOrCreateLocation("TEST-DELIVERY");

        // Create an order owned by victim
        OrderEntity victimOrder = new OrderEntity();
        victimOrder.setOrderCode("ORD-VICTIM");
        victimOrder.setStudentName("Victim");
        victimOrder.setPriority(1);
        victimOrder.setStatus("pending");
        victimOrder.setSender(victim);
        victimOrder.setPickupLocation(pickup);
        victimOrder.setDeliveryLocation(delivery);
        orderRepository.save(victimOrder);

        // Attacker tries to track victim's order
        mockMvc.perform(get("/orders/{id}/track", victimOrder.getId())
                .header("Authorization", "Bearer " + attackerToken)
                .contentType(MediaType.APPLICATION_JSON))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("FORBIDDEN"));
    }

    /**
     * TEST 2: trackOrder denies access to legacy orders for non-admin
     * Non-admin cannot track orders with null sender.
     */
    @Test
    void trackOrder_shouldDenyLegacyOrderForNonAdmin() throws Exception {
        // Create a regular user
        String senderToken = createTestUser("sender@track.com", "USER").token;

        // Create locations
        LocationEntity pickup = getOrCreateLocation("LEGACY-PICKUP");
        LocationEntity delivery = getOrCreateLocation("LEGACY-DELIVERY");

        // Create a legacy order (null sender)
        OrderEntity legacyOrder = new OrderEntity();
        legacyOrder.setOrderCode("ORD-LEGACY");
        legacyOrder.setStudentName("Legacy");
        legacyOrder.setPriority(1);
        legacyOrder.setStatus("pending");
        legacyOrder.setSender(null); // LEGACY ORDER - no sender
        legacyOrder.setPickupLocation(pickup);
        legacyOrder.setDeliveryLocation(delivery);
        orderRepository.save(legacyOrder);

        // Non-admin tries to track legacy order
        mockMvc.perform(get("/orders/{id}/track", legacyOrder.getId())
                .header("Authorization", "Bearer " + senderToken)
                .contentType(MediaType.APPLICATION_JSON))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("FORBIDDEN"));
    }

    /**
     * TEST 3: trackOrder allows owner access
     * Order sender can track their own order.
     */
    @Test
    void trackOrder_shouldAllowOwner() throws Exception {
        // Create owner
        String ownerEmail = "owner@test.com";
        UserEntity owner = new UserEntity();
        owner.setFullName("Owner User");
        owner.setEmail(ownerEmail);
        owner.setPasswordHash(passwordEncoder.encode("password"));
        owner.setRole("STUDENT");
        userRepository.save(owner);
        String ownerToken = jwtService.generateToken(owner);

        // Create locations
        LocationEntity pickup = getOrCreateLocation("OWNER-PICKUP");
        LocationEntity delivery = getOrCreateLocation("OWNER-DELIVERY");

        // Create order owned by owner
        OrderEntity ownerOrder = new OrderEntity();
        ownerOrder.setOrderCode("ORD-OWNER");
        ownerOrder.setStudentName("Owner");
        ownerOrder.setPriority(1);
        ownerOrder.setStatus("pending");
        ownerOrder.setSender(owner);
        ownerOrder.setPickupLocation(pickup);
        ownerOrder.setDeliveryLocation(delivery);
        orderRepository.save(ownerOrder);

        // Owner tracks their own order
        mockMvc.perform(get("/orders/{id}/track", ownerOrder.getId())
                .header("Authorization", "Bearer " + ownerToken)
                .contentType(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.orderId").value(ownerOrder.getId().toString()))
                .andExpect(jsonPath("$.status").value("pending"))
                .andExpect(jsonPath("$.lastUpdate").exists());
    }

    /**
     * TEST 4: Admin can access legacy orders
     */
    @Test
    void trackOrder_shouldAllowAdminForLegacyOrder() throws Exception {
        // Create admin
        String adminToken = createTestUser("admin@test.com", "ADMIN").token;

        // Create locations
        LocationEntity pickup = getOrCreateLocation("ADMIN-PICKUP");
        LocationEntity delivery = getOrCreateLocation("ADMIN-DELIVERY");

        // Create legacy order
        OrderEntity legacyOrder = new OrderEntity();
        legacyOrder.setOrderCode("ORD-ADMIN-LEGACY");
        legacyOrder.setStudentName("Legacy");
        legacyOrder.setPriority(1);
        legacyOrder.setStatus("pending");
        legacyOrder.setSender(null);
        legacyOrder.setPickupLocation(pickup);
        legacyOrder.setDeliveryLocation(delivery);
        orderRepository.save(legacyOrder);

        // Admin tracks legacy order
        mockMvc.perform(get("/orders/{id}/track", legacyOrder.getId())
                .header("Authorization", "Bearer " + adminToken)
                .contentType(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.orderId").value(legacyOrder.getId().toString()));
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
