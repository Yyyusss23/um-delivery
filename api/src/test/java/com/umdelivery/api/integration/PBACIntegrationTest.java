package com.umdelivery.api.integration;

import com.umdelivery.api.entity.DriverEntity;
import com.umdelivery.api.entity.OrderEntity;
import com.umdelivery.api.entity.UserEntity;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.ResultActions;

import java.util.UUID;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

public class PBACIntegrationTest extends BaseIntegrationTest {

    private String adminToken;
    private String user1Token;
    private String user2Token;
    private String driver1Token;
    private String driver2Token;
    private UserEntity user1;
    private UserEntity user2;
    private DriverEntity driver1;
    private DriverEntity driver2;

    // Repositories
    @org.springframework.beans.factory.annotation.Autowired
    private com.umdelivery.api.repository.OrderRepository orderRepository;

    @org.springframework.beans.factory.annotation.Autowired
    private com.umdelivery.api.repository.LocationRepository locationRepository;

    private com.umdelivery.api.entity.LocationEntity locA;
    private com.umdelivery.api.entity.LocationEntity locB;

    @BeforeEach
    void setupData() {
        TestUser admin = createTestUser("admin@pbac.com", "ADMIN");
        adminToken = admin.token;

        TestUser u1 = createTestUser("user1@pbac.com", "USER");
        user1Token = u1.token;
        user1 = u1.user;

        TestUser u2 = createTestUser("user2@pbac.com", "USER");
        user2Token = u2.token;
        user2 = u2.user;

        TestUser d1 = createTestUser("driver1@pbac.com", "DRIVER");
        driver1Token = d1.token;
        driver1 = d1.driver;

        TestUser d2 = createTestUser("driver2@pbac.com", "DRIVER");
        driver2Token = d2.token;
        driver2 = d2.driver;

        locA = createLocation("LocA");
        locB = createLocation("LocB");
    }

    private com.umdelivery.api.entity.LocationEntity createLocation(String name) {
        com.umdelivery.api.entity.LocationEntity loc = new com.umdelivery.api.entity.LocationEntity();
        loc.setName(name);
        loc.setLatitude(0.0);
        loc.setLongitude(0.0);
        loc.setCode("LOC-" + UUID.randomUUID().toString().substring(0, 8));
        // Add other required fields if any (e.g. address? code? check entity)
        // Assuming minimal for now or check LocationEntity later if fails
        return locationRepository.save(loc);
    }

    private OrderEntity createOrder(UserEntity sender, DriverEntity driver) {
        OrderEntity order = new OrderEntity();
        order.setSender(sender);
        order.setAssignedDriver(driver);
        order.setStatus(driver != null ? "assigned" : "pending");
        order.setStudentName("Student");
        order.setOrderCode(UUID.randomUUID().toString());
        order.setPickupLocation(locA);
        order.setDeliveryLocation(locB);
        order.setDescription("Test Order");
        return orderRepository.save(order);
    }

    @Test
    void shouldAllowAdminToViewAnyOrder() throws Exception {
        OrderEntity order = createOrder(user1, null);

        mockMvc.perform(get("/orders/" + order.getId())
                .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk());
    }

    @Test
    void shouldAllowSenderToViewOwnOrder() throws Exception {
        OrderEntity order = createOrder(user1, null);

        mockMvc.perform(get("/orders/" + order.getId())
                .header("Authorization", "Bearer " + user1Token))
                .andExpect(status().isOk());
    }

    @Test
    void shouldRejectRandomUserViewingOrder() throws Exception {
        OrderEntity order = createOrder(user1, null);

        mockMvc.perform(get("/orders/" + order.getId())
                .header("Authorization", "Bearer " + user2Token))
                .andExpect(status().isForbidden());
    }

    @Test
    void shouldAllowAssignedDriverToViewOrder() throws Exception {
        OrderEntity order = createOrder(user1, driver1);

        mockMvc.perform(get("/orders/" + order.getId())
                .header("Authorization", "Bearer " + driver1Token))
                .andExpect(status().isOk());
    }

    @Test
    void shouldRejectUnassignedDriverViewingOrder() throws Exception {
        OrderEntity order = createOrder(user1, driver1);

        mockMvc.perform(get("/orders/" + order.getId())
                .header("Authorization", "Bearer " + driver2Token))
                .andExpect(status().isForbidden());
    }

    @Test
    void shouldRejectDriverFromUnassigning() throws Exception {
        OrderEntity order = createOrder(user1, driver1);

        // Unassign is POST /orders/{id}/unassign
        mockMvc.perform(post("/orders/" + order.getId() + "/unassign")
                .header("Authorization", "Bearer " + driver1Token))
                .andExpect(status().isForbidden());
    }

    @Test
    void shouldAllowAdminToUnassign() throws Exception {
        OrderEntity order = createOrder(user1, driver1);

        mockMvc.perform(post("/orders/" + order.getId() + "/unassign")
                .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk());
    }

    @Test
    void shouldRejectUnauthenticatedRequest() throws Exception {
        mockMvc.perform(get("/orders"))
                .andExpect(status().isUnauthorized()); // Expect 401
    }

    @Test
    void shouldRejectSenderAccessingAnotherSenderOrder() throws Exception {
        // User1 is Sender. User2 is another Sender.
        OrderEntity order = createOrder(user1, null);

        mockMvc.perform(get("/orders/" + order.getId())
                .header("Authorization", "Bearer " + user2Token))
                .andDo(org.springframework.test.web.servlet.result.MockMvcResultHandlers.print())
                .andExpect(status().isForbidden());
    }

    @Test
    void shouldRejectDriverAccessingUnassignedOrder() throws Exception {
        OrderEntity order = createOrder(user1, null); // Unassigned

        mockMvc.perform(get("/orders/" + order.getId())
                .header("Authorization", "Bearer " + driver1Token))
                .andExpect(status().isForbidden());
    }

    @Test
    void shouldRejectDriverAccessingAnotherDriverOrder() throws Exception {
        OrderEntity order = createOrder(user1, driver1); // Assigned to Driver1

        mockMvc.perform(get("/orders/" + order.getId())
                .header("Authorization", "Bearer " + driver2Token))
                .andExpect(status().isForbidden());
    }
}
