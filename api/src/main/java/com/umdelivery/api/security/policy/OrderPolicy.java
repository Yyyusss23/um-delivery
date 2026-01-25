package com.umdelivery.api.security.policy;

import com.umdelivery.api.entity.DriverEntity;
import com.umdelivery.api.entity.OrderEntity;
import org.springframework.stereotype.Component;

@Component
public class OrderPolicy {

    public PolicyResult check(Action action, OrderEntity order, PolicyContext context) {
        if (context.isAdmin()) {
            return PolicyResult.success(); // Admin has FULL access to orders
        }

        if (!context.isAuthenticated()) {
            return PolicyResult.failure("UNAUTHENTICATED");
        }

        boolean isSenderOwner = order.getSender() != null &&
                order.getSender().getId().equals(context.getUser().get().getId());

        boolean isAssignedDriver = false;
        if (context.getDriverProfile().isPresent() && order.getAssignedDriver() != null) {
            if (order.getAssignedDriver().getId().equals(context.getDriverProfile().get().getId())) {
                isAssignedDriver = true;
            }
        }

        switch (action) {
            case VIEW:
            case VIEW_LIST:
            case TRACK:
            case VIEW_RATINGS:
                if (isSenderOwner || isAssignedDriver)
                    return PolicyResult.success();
                return PolicyResult.failure("NOT_OWNER");

            case VIEW_BIDS:
                // Only SenderOwner (and Admin) can view Bids
                if (isSenderOwner)
                    return PolicyResult.success();
                return PolicyResult.failure("NOT_OWNER");

            case PLACE_BID:
                // Only Drivers can place bids
                if (context.getDriverProfile().isPresent())
                    return PolicyResult.success();
                return PolicyResult.failure("PROFILE_REQUIRED");

            case UPDATE_STATUS:
                // Drivers: assigned only
                if (isAssignedDriver) {
                    return PolicyResult.success();
                }
                return PolicyResult.failure("NOT_ASSIGNED");

            case CANCEL:
                // Sender can cancel if PENDING or ASSIGNED
                if (isSenderOwner) {
                    String status = order.getStatus();
                    if ("pending".equalsIgnoreCase(status) || "assigned".equalsIgnoreCase(status)) {
                        return PolicyResult.success();
                    }
                    return PolicyResult.failure("INVALID_STATE");
                }
                return PolicyResult.failure("NOT_OWNER");

            case RATE:
                // Must be delivered
                if (!"delivered".equalsIgnoreCase(order.getStatus())) {
                    return PolicyResult.failure("INVALID_STATE");
                }
                // Sender or Driver
                if (isSenderOwner || isAssignedDriver)
                    return PolicyResult.success();
                return PolicyResult.failure("NOT_OWNER");

            case ASSIGN:
            case UNASSIGN:
            case COMPLETE:
                // Admin only (handled at top)
                return PolicyResult.failure("ROLE_MISSING");

            default:
                return PolicyResult.failure("UNKNOWN_ACTION");
        }
    }
}
