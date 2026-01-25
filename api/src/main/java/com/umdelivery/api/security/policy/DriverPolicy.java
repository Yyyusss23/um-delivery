package com.umdelivery.api.security.policy;

import com.umdelivery.api.entity.DriverEntity;
import org.springframework.stereotype.Component;

@Component
public class DriverPolicy {

    public PolicyResult check(Action action, DriverEntity targetDriver, PolicyContext context) {
        if (context.isAdmin()) {
            return PolicyResult.success();
        }

        if (!context.isAuthenticated()) {
            return PolicyResult.failure("UNAUTHENTICATED");
        }

        boolean isSelf = false;
        if (context.getDriverProfile().isPresent() &&
                context.getDriverProfile().get().getId().equals(targetDriver.getId())) {
            isSelf = true;
        } else if (targetDriver.getUser() != null &&
                targetDriver.getUser().getId().equals(context.getUser().get().getId())) {
            isSelf = true;
        }

        switch (action) {
            case VIEW:
            case VIEW_ORDERS:
            case UPDATE: // Profile update
                if (isSelf)
                    return PolicyResult.success();
                return PolicyResult.failure("NOT_OWNER");

            case RESOLVE_UPDATE:
            case MANAGE: // Approve/Reject/Ban
            case DELETE:
                return PolicyResult.failure("ROLE_MISSING"); // Admin only

            default:
                return PolicyResult.failure("UNKNOWN_ACTION");
        }
    }
}
