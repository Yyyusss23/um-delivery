package com.umdelivery.api.integration;

import com.umdelivery.api.entity.DriverEntity;
import com.umdelivery.api.entity.OrderEntity;
import com.umdelivery.api.entity.UserEntity;
import com.umdelivery.api.entity.LocationEntity;
import com.umdelivery.api.repository.OrderRepository;
import com.umdelivery.api.repository.LocationRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;

import java.util.UUID;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * P1 Security Tests: Verify RatingController authorization checks.
 * 
 * Tests that:
 * - Only the actual sender can rate as "sender"
 * - Only the assigned driver can rate as "driver"
 * - Only authorized users can view ratings
 */
@SuppressWarnings("null")
public class RatingControllerSecurityTest extends BaseIntegrationTest {

    @Autowired
    private OrderRepository orderRepository;

    @Autowired
    private LocationRepository locationRepository;

    @Test
    void shouldRejectRatingFromNonSender() throws Exception {
        // Arrange: Order owned by sender
        createTestUser("sender@test.com", "SENDER");
        UserEntity sender = userRepository.findByEmail("sender@test.com").orElseThrow();
        OrderEntity order = createDeliveredOrder(sender, null);

        // Attacker tries to rate
        String attackerToken = createTestUser("attacker@test.com", "SENDER").token;

        mockMvc.perform(post("/orders/" + order.getId() + "/rate")
                .header("Authorization", "Bearer " + attackerToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"raterType\": \"sender\", \"rating\": 5}"))
                .andExpect(status().isForbidden());
    }

    @Test
    void shouldRejectRatingFromNonAssignedDriver() throws Exception {
        createTestUser("sender2@test.com", "SENDER");
        UserEntity sender = userRepository.findByEmail("sender2@test.com").orElseThrow();
        createTestUser("driver1@test.com", "DRIVER");
        DriverEntity assignedDriver = driverRepository.findByEmail("driver1@test.com").orElseThrow();
        OrderEntity order = createDeliveredOrder(sender, assignedDriver);

        // Different driver tries to rate
        String attackerDriverToken = createTestUser("driver2@test.com", "DRIVER").token;

        mockMvc.perform(post("/orders/" + order.getId() + "/rate")
                .header("Authorization", "Bearer " + attackerDriverToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"raterType\": \"driver\", \"rating\": 4}"))
                .andExpect(status().isForbidden());
    }

    @Test
    void shouldAllowSenderToRateOwnOrder() throws Exception {
        String senderToken = createTestUser("sender@rate.com", "USER").token;
        UserEntity sender = userRepository.findByEmail("sender@rate.com").orElseThrow();
        createTestUser("driver3@test.com", "DRIVER");
        DriverEntity driver = driverRepository.findByEmail("driver3@test.com").orElseThrow();
        OrderEntity order = createDeliveredOrder(sender, driver);

        mockMvc.perform(post("/orders/" + order.getId() + "/rate")
                .header("Authorization", "Bearer " + senderToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"raterType\": \"sender\", \"rating\": 5}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true));
    }

    @Test
    void shouldAllowAssignedDriverToRate() throws Exception {
        createTestUser("sender4@test.com", "SENDER");
        UserEntity sender = userRepository.findByEmail("sender4@test.com").orElseThrow();

        String driverToken = createTestUser("driver4@test.com", "DRIVER").token;
        DriverEntity driver = driverRepository.findByEmail("driver4@test.com").orElseThrow();
        OrderEntity order = createDeliveredOrder(sender, driver);

        mockMvc.perform(post("/orders/" + order.getId() + "/rate")
                .header("Authorization", "Bearer " + driverToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"raterType\": \"driver\", \"rating\": 4}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true));
    }

    @Test
    void shouldRejectViewingRatingsFromUnauthorizedUser() throws Exception {
        createTestUser("sender5@test.com", "SENDER");
        UserEntity sender = userRepository.findByEmail("sender5@test.com").orElseThrow();
        OrderEntity order = createDeliveredOrder(sender, null);

        String attackerToken = createTestUser("attacker2@test.com", "SENDER").token;

        mockMvc.perform(get("/orders/" + order.getId() + "/ratings")
                .header("Authorization", "Bearer " + attackerToken))
                .andExpect(status().isForbidden());
    }

    @Test
    void shouldAllowAdminToViewAnyRatings() throws Exception {
        createTestUser("sender6@test.com", "SENDER");
        UserEntity sender = userRepository.findByEmail("sender6@test.com").orElseThrow();
        OrderEntity order = createDeliveredOrder(sender, null);

        String adminToken = createTestUser("admin@test.com", "ADMIN").token;

        mockMvc.perform(get("/orders/" + order.getId() + "/ratings")
                .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.ratings").isArray());
    }

    private OrderEntity createDeliveredOrder(UserEntity sender, DriverEntity assignedDriver) {
        OrderEntity order = new OrderEntity();
        order.setOrderCode("ORD-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase());
        order.setStudentName(sender.getFullName());
        order.setSender(sender);
        order.setAssignedDriver(assignedDriver);
        order.setStatus("delivered");
        order.setOrderTime(System.currentTimeMillis());
        order.setPriority(2);
        order.setOfferPrice(10.0);

        // Fix: Populate mandatory locations
        LocationEntity pickup = new LocationEntity();
        pickup.setName("Pickup Point");
        pickup.setCode("PICKUP-" + UUID.randomUUID().toString().substring(0, 8));
        pickup.setLatitude(3.1200);
        pickup.setLongitude(101.6500);
        pickup = locationRepository.save(pickup);

        LocationEntity delivery = new LocationEntity();
        delivery.setName("Delivery Point");
        delivery.setCode("DELIV-" + UUID.randomUUID().toString().substring(0, 8));
        delivery.setLatitude(3.1300);
        delivery.setLongitude(101.6600);
        delivery = locationRepository.save(delivery);

        order.setPickupLocation(pickup);
        order.setDeliveryLocation(delivery);

        return orderRepository.save(order);
    }
}
