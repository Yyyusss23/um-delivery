package com.umdelivery.api.security.policy;

import com.umdelivery.api.entity.BidEntity;
import org.springframework.stereotype.Component;

@Component
public class BidPolicy {

    public PolicyResult check(Action action, BidEntity bid, PolicyContext context) {
        if (context.isAdmin()) {
            return PolicyResult.success();
        }

        if (!context.isAuthenticated()) {
            return PolicyResult.failure("UNAUTHENTICATED");
        }

        // Actions on a Bid generally require being the Order Owner (Sender)
        // who receives the bid.
        // Or possibly the Driver who placed it (VIEW own bid? DELETE/CANCEL?)

        boolean isSenderOwner = false;
        if (context.getUser().isPresent() && bid.getOrder() != null && bid.getOrder().getSender() != null) {
            if (bid.getOrder().getSender().getId().equals(context.getUser().get().getId())) {
                isSenderOwner = true;
            }
        }

        switch (action) {
            case ACCEPT_BID:
            case REJECT_BID:
                if (isSenderOwner)
                    return PolicyResult.success();
                return PolicyResult.failure("NOT_OWNER");

            case VIEW:
                // Sender or Bidder
                boolean isBidder = context.getDriverProfile().isPresent() &&
                        bid.getDriver().getId().equals(context.getDriverProfile().get().getId());
                if (isSenderOwner || isBidder)
                    return PolicyResult.success();
                return PolicyResult.failure("NOT_OWNER");

            default:
                return PolicyResult.failure("UNKNOWN_ACTION");
        }
    }
}
