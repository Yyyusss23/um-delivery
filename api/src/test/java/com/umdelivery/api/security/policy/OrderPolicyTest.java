package com.umdelivery.api.security.policy;

import com.umdelivery.api.entity.DriverEntity;
import com.umdelivery.api.entity.OrderEntity;
import com.umdelivery.api.entity.UserEntity;
import org.junit.jupiter.api.Test;

import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class OrderPolicyTest {

    private final OrderPolicy policy = new OrderPolicy();

    // Existing Tests
    @Test
    void adminCanDoEverything() {
        PolicyContext context = new PolicyContext(new UserEntity(), null, true);
        OrderEntity order = new OrderEntity();

        assertTrue(policy.check(Action.VIEW, order, context).allowed());
        assertTrue(policy.check(Action.CANCEL, order, context).allowed());
        assertTrue(policy.check(Action.ASSIGN, order, context).allowed());
    }

    @Test
    void senderCanViewOwnOrder() {
        UserEntity sender = new UserEntity();
        sender.setId(UUID.randomUUID());
        PolicyContext context = new PolicyContext(sender, null, false);
        OrderEntity order = new OrderEntity();
        order.setSender(sender);
        assertTrue(policy.check(Action.VIEW, order, context).allowed());
    }

    @Test
    void randomUserCannotViewOrder() {
        UserEntity sender = new UserEntity();
        sender.setId(UUID.randomUUID());
        UserEntity random = new UserEntity();
        random.setId(UUID.randomUUID()); // Different ID
        PolicyContext context = new PolicyContext(random, null, false);
        OrderEntity order = new OrderEntity();
        order.setSender(sender);
        assertFalse(policy.check(Action.VIEW, order, context).allowed());
    }

    @Test
    void assignedDriverCanViewAndTrack() {
        UserEntity driverUser = new UserEntity();
        driverUser.setId(UUID.randomUUID());
        DriverEntity driver = new DriverEntity();
        driver.setUser(driverUser);
        driver.setId(UUID.randomUUID());
        driver.setRiderId("R-POL-1"); // ADDED
        PolicyContext context = new PolicyContext(driverUser, driver, false);
        OrderEntity order = new OrderEntity();
        order.setAssignedDriver(driver);
        assertTrue(policy.check(Action.VIEW, order, context).allowed());
        assertTrue(policy.check(Action.TRACK, order, context).allowed());
    }

    @Test
    void assignedDriverCanUpdateStatus() {
        DriverEntity driver = new DriverEntity();
        driver.setId(UUID.randomUUID());
        driver.setRiderId("R-POL-2"); // ADDED
        PolicyContext context = new PolicyContext(new UserEntity(), driver, false);
        OrderEntity order = new OrderEntity();
        order.setAssignedDriver(driver);
        assertTrue(policy.check(Action.UPDATE_STATUS, order, context).allowed());
    }

    @Test
    void unassignedDriverCannotUpdateStatus() {
        DriverEntity driver1 = new DriverEntity();
        driver1.setId(UUID.randomUUID());
        driver1.setRiderId("R-POL-3"); // ADDED
        DriverEntity driver2 = new DriverEntity();
        driver2.setId(UUID.randomUUID());
        driver2.setRiderId("R-POL-4"); // ADDED
        PolicyContext context = new PolicyContext(new UserEntity(), driver1, false);
        OrderEntity order = new OrderEntity();
        order.setAssignedDriver(driver2);
        assertFalse(policy.check(Action.UPDATE_STATUS, order, context).allowed());
    }

    // New Negative Tests

    @Test
    void senderCannotCancelDeliveringOrder() {
        UserEntity sender = new UserEntity();
        sender.setId(UUID.randomUUID());
        PolicyContext context = new PolicyContext(sender, null, false);
        OrderEntity order = new OrderEntity();
        order.setSender(sender);
        order.setStatus("delivering");
        assertFalse(policy.check(Action.CANCEL, order, context).allowed());
    }

    @Test
    void senderCanRateDeliveredOrder() {
        UserEntity sender = new UserEntity();
        sender.setId(UUID.randomUUID());
        PolicyContext context = new PolicyContext(sender, null, false);
        OrderEntity order = new OrderEntity();
        order.setSender(sender);
        order.setStatus("delivered");
        assertTrue(policy.check(Action.RATE, order, context).allowed());
    }

    @Test
    void senderCannotRatePendingOrder() {
        UserEntity sender = new UserEntity();
        sender.setId(UUID.randomUUID());
        PolicyContext context = new PolicyContext(sender, null, false);
        OrderEntity order = new OrderEntity();
        order.setSender(sender);
        order.setStatus("pending");
        assertFalse(policy.check(Action.RATE, order, context).allowed());
    }

    @Test
    void driverCanRateDeliveredOrder() {
        DriverEntity driver = new DriverEntity();
        driver.setId(UUID.randomUUID());
        driver.setRiderId("R-POL-5"); // ADDED
        PolicyContext context = new PolicyContext(new UserEntity(), driver, false);
        OrderEntity order = new OrderEntity();
        order.setAssignedDriver(driver);
        order.setStatus("delivered");
        assertTrue(policy.check(Action.RATE, order, context).allowed());
    }
}
