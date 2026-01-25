package com.umdelivery.api.integration;

import com.umdelivery.api.entity.DriverEntity;
import com.umdelivery.api.entity.OrderEntity;
import com.umdelivery.api.entity.UserEntity;
import com.umdelivery.api.entity.LocationEntity;
import com.umdelivery.api.repository.OrderRepository;
import com.umdelivery.api.repository.LocationRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

import java.util.UUID;

import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.is;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

public class PBACListEndpointScopingTest extends BaseIntegrationTest {

    @Autowired
    private OrderRepository orderRepository;
    @Autowired
    private LocationRepository locationRepository;

    private String tokenAdmin;
    private String tokenSenderA, tokenSenderB;
    private String tokenDriverA, tokenDriverB;

    private UserEntity senderA, senderB;
    private DriverEntity driverA, driverB;
    private LocationEntity locA, locB;

    @BeforeEach
    void setupData() {
        TestUser admin = createTestUser("admin_scope@test.com", "ADMIN");
        tokenAdmin = admin.token;

        TestUser sa = createTestUser("senderA@test.com", "USER");
        tokenSenderA = sa.token;
        senderA = sa.user;

        TestUser sb = createTestUser("senderB@test.com", "USER");
        tokenSenderB = sb.token;
        senderB = sb.user;

        TestUser da = createTestUser("driverA@test.com", "DRIVER");
        tokenDriverA = da.token;
        driverA = da.driver;

        TestUser db = createTestUser("driverB@test.com", "DRIVER");
        tokenDriverB = db.token;
        driverB = db.driver;

        locA = createLocation("LocA");
        locB = createLocation("LocB");

        // Clear existing orders to ensure counts are exact
        orderRepository.deleteAll();

        // Create Orders
        // Order 1: Sender A, No Driver
        createOrder(senderA, null, "Order1");
        // Order 2: Sender A, Driver A
        createOrder(senderA, driverA, "Order2");
        // Order 3: Sender B, Driver B
        createOrder(senderB, driverB, "Order3");
        // Order 4: Sender B, No Driver
        createOrder(senderB, null, "Order4");
    }

    private LocationEntity createLocation(String name) {
        LocationEntity loc = new LocationEntity();
        loc.setName(name);
        loc.setCode(UUID.randomUUID().toString()); // Fix: Code is required
        loc.setLatitude(1.0);
        loc.setLongitude(1.0);
        return locationRepository.save(loc);
    }

    private void createOrder(UserEntity sender, DriverEntity driver, String desc) {
        OrderEntity o = new OrderEntity();
        o.setSender(sender);
        o.setAssignedDriver(driver);
        o.setStatus(driver != null ? "assigned" : "pending");
        o.setStudentName("Test Student");
        o.setOrderCode(UUID.randomUUID().toString());
        o.setPickupLocation(locA);
        o.setDeliveryLocation(locB);
        o.setDescription(desc);
        orderRepository.save(o);
    }

    @Test
    void adminScoping_ShouldSeeAllOrders() throws Exception {
        // Sanity Check
        long count = orderRepository.count();
        if (count != 4) {
            throw new IllegalStateException("Setup failed. Expected 4 orders, found " + count);
        }

        mockMvc.perform(get("/orders")
                .header("Authorization", "Bearer " + tokenAdmin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.orders", hasSize(4)))
                .andExpect(jsonPath("$.total", is(4)));
    }

    @Test
    void senderAScoping_ShouldSeeOnlyOwnOrders() throws Exception {
        // Sender A owns Order1 and Order2
        mockMvc.perform(get("/orders")
                .header("Authorization", "Bearer " + tokenSenderA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.orders", hasSize(2)))
                .andExpect(jsonPath("$.total", is(2)));
    }

    @Test
    void senderBScoping_ShouldSeeOnlyOwnOrders() throws Exception {
        // Sender B owns Order3 and Order4
        mockMvc.perform(get("/orders")
                .header("Authorization", "Bearer " + tokenSenderB))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.orders", hasSize(2)))
                .andExpect(jsonPath("$.total", is(2)));
    }

    @Test
    void driverAScoping_ShouldSeeOnlyAssignedOrders() throws Exception {
        // Driver A assigned to Order2 only
        // (Wait, Sender A is user. Driver A is user with Driver profile)
        // Order 2 assigned to DriverA.
        // Does findByUserPaginated return assigned orders for Driver?
        // Query logic: o.sender.id = :userId OR (assignedDriver.user.id = :userId)
        // So DriverA (User) matches assignedDriver.user.id.
        // Expect Order2.

        mockMvc.perform(get("/orders")
                .header("Authorization", "Bearer " + tokenDriverA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.orders", hasSize(1)))
                .andExpect(jsonPath("$.orders[0].description", is("Order2")));
    }
}
