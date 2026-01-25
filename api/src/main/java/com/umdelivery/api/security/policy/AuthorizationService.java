package com.umdelivery.api.security.policy;

import com.umdelivery.api.entity.DriverEntity;
import com.umdelivery.api.entity.OrderEntity;
import com.umdelivery.api.entity.UserEntity;
import com.umdelivery.api.entity.BidEntity;
import com.umdelivery.api.repository.DriverRepository;
import com.umdelivery.api.repository.OrderRepository;
import com.umdelivery.api.repository.BidRepository;
import com.umdelivery.api.service.CurrentUserService;
import org.springframework.context.annotation.Lazy;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import com.umdelivery.api.security.policy.PolicyResult;

import java.util.Optional;
import java.util.UUID;

@Service
public class AuthorizationService {

    private final CurrentUserService currentUserService;
    private final OrderRepository orderRepository;
    private final DriverRepository driverRepository;
    private final BidRepository bidRepository;

    // Policy Implementations
    private final OrderPolicy orderPolicy;
    private final DriverPolicy driverPolicy;
    private final BidPolicy bidPolicy;

    public AuthorizationService(CurrentUserService currentUserService,
            OrderRepository orderRepository,
            DriverRepository driverRepository,
            BidRepository bidRepository,
            @Lazy OrderPolicy orderPolicy,
            @Lazy DriverPolicy driverPolicy,
            @Lazy BidPolicy bidPolicy) {
        this.currentUserService = currentUserService;
        this.orderRepository = orderRepository;
        this.driverRepository = driverRepository;
        this.bidRepository = bidRepository;
        this.orderPolicy = orderPolicy;
        this.driverPolicy = driverPolicy;
        this.bidPolicy = bidPolicy;
    }

    /**
     * Builds the policy context from current security context.
     */
    public PolicyContext buildContext() {
        Optional<UserEntity> userOpt = currentUserService.getCurrentUser();
        if (userOpt.isEmpty()) {
            return PolicyContext.anonymous();
        }
        UserEntity user = userOpt.get();
        boolean isAdmin = currentUserService.isAdmin();
        Optional<DriverEntity> driverOpt = currentUserService.getCurrentDriver();

        return new PolicyContext(user, driverOpt.orElse(null), isAdmin);
    }

    /**
     * Authorize action on a loaded resource.
     */
    @Transactional(readOnly = true)
    public void authorize(Action action, Object resource) {
        PolicyContext context = buildContext();

        PolicyResult result;
        String denyReason = "POLICY_DENY";

        if (resource instanceof OrderEntity) {
            result = orderPolicy.check(action, (OrderEntity) resource, context);
        } else if (resource instanceof DriverEntity) {
            result = driverPolicy.check(action, (DriverEntity) resource, context);
        } else if (resource instanceof BidEntity) {
            result = bidPolicy.check(action, (BidEntity) resource, context);
        } else {
            // Default deny for unknown resources or implement GenericPolicy
            result = PolicyResult.failure("UNKNOWN_RESOURCE");
        }

        if (!result.allowed()) {
            UUID userId = (context.getUser().isPresent()) ? context.getUser().get().getId() : null;
            denyReason = result.reason();

            // Get Request Context
            String path = "Unknown";
            String method = "Unknown";
            String traceId = org.slf4j.MDC.get("traceId");

            try {
                org.springframework.web.context.request.ServletRequestAttributes attrs = (org.springframework.web.context.request.ServletRequestAttributes) org.springframework.web.context.request.RequestContextHolder
                        .getRequestAttributes();
                if (attrs != null) {
                    path = attrs.getRequest().getRequestURI();
                    method = attrs.getRequest().getMethod();
                }
            } catch (Exception e) {
                // Ignore context lookup failure during async or test
            }

            // Extract Resource ID safely
            String resourceId = "N/A";
            if (resource instanceof com.umdelivery.api.entity.OrderEntity)
                resourceId = ((com.umdelivery.api.entity.OrderEntity) resource).getId().toString();
            else if (resource instanceof com.umdelivery.api.entity.DriverEntity)
                resourceId = ((com.umdelivery.api.entity.DriverEntity) resource).getId().toString();
            else if (resource instanceof com.umdelivery.api.entity.BidEntity)
                resourceId = ((com.umdelivery.api.entity.BidEntity) resource).getId().toString();

            org.slf4j.LoggerFactory.getLogger(AuthorizationService.class)
                    .warn("EVENT=AUTHZ_DENY userId={} action={} resourceType={} resourceId={} reason={} path={} method={} traceId={}",
                            userId, action, resource.getClass().getSimpleName(), resourceId, denyReason, path, method,
                            traceId);
            throw new AccessDeniedException(denyReason);
        }
    }

    /**
     * Authorize action on a resource ID (fetches resource).
     */
    @Transactional(readOnly = true)
    public void authorize(Action action, ResourceType type, UUID id) {
        Object resource = null;

        switch (type) {
            case ORDER:
                resource = orderRepository.findById(id)
                        .orElseThrow(() -> new com.umdelivery.api.exception.ResourceNotFoundException(
                                "Order not found with ID: " + id));
                break;
            case DRIVER:
                resource = driverRepository.findById(id)
                        .orElseThrow(() -> new com.umdelivery.api.exception.ResourceNotFoundException(
                                "Driver not found with ID: " + id));
                break;
            case BID:
                resource = bidRepository.findById(id)
                        .orElseThrow(() -> new com.umdelivery.api.exception.ResourceNotFoundException(
                                "Bid not found with ID: " + id));
                break;
            default:
                throw new IllegalArgumentException("Unsupported resource type for ID lookup"); // This is truly internal
                                                                                               // error/bad request if
                                                                                               // type is wrong
        }

        authorize(action, resource);
    }

    /**
     * Authorize global actions (no specific resource).
     */
    public void authorize(Action action, ResourceType type) {
        PolicyContext context = buildContext();
        boolean allowed = false;

        if (type == ResourceType.ADMIN_AREA) {
            allowed = context.isAdmin();
        } else if (type == ResourceType.DRIVER && action == Action.VIEW_LIST) {
            // Admin only can view all drivers list
            allowed = context.isAdmin();
        } else if (type == ResourceType.ORDER) {
            if (action == Action.VIEW_LIST || action == Action.CREATE) {
                // Any authenticated user can view list (scoped) or create order
                allowed = context.isAuthenticated();
            }
        }

        if (!allowed) {
            throw new AccessDeniedException("Access Denied");
        }
    }
}
