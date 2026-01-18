package com.umdelivery.api.service;

import com.umdelivery.api.entity.BidEntity;
import com.umdelivery.api.entity.DriverEntity;
import com.umdelivery.api.entity.OrderEntity;
import com.umdelivery.api.repository.BidRepository;
import com.umdelivery.api.repository.DriverRepository;
import com.umdelivery.api.repository.OrderRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
public class BidService {

    private final BidRepository bidRepository;
    private final OrderRepository orderRepository;
    private final DriverRepository driverRepository;
    private final PersistenceService persistenceService;
    private final CurrentUserService currentUserService;
    private final OrderAssignmentService orderAssignmentService;

    public BidService(BidRepository bidRepository,
            OrderRepository orderRepository,
            DriverRepository driverRepository,
            PersistenceService persistenceService,
            CurrentUserService currentUserService,
            OrderAssignmentService orderAssignmentService) {
        this.bidRepository = bidRepository;
        this.orderRepository = orderRepository;
        this.driverRepository = driverRepository;
        this.persistenceService = persistenceService;
        this.currentUserService = currentUserService;
        this.orderAssignmentService = orderAssignmentService;
    }

    @Transactional(readOnly = true)
    public List<BidEntity> getBidsForOrder(UUID orderId) {
        return bidRepository.findByOrderId(orderId);
    }

    @Transactional(readOnly = true)
    public List<BidEntity> getBidsForDriver(UUID driverId) {
        // Could enforce ownership here too, but reading bids is less critical than
        // placing/accepting
        // For now, let's allow fetching - but typically a driver should only see their
        // own bids
        return bidRepository.findByDriverId(driverId);
    }

    @Transactional
    public BidEntity placeBid(UUID orderId, Double amount) {
        // SECURITY: Derive driver from Auth Context
        DriverEntity driver = currentUserService.requireDriver();

        OrderEntity order = orderRepository.findById(orderId)
                .orElseThrow(() -> new IllegalArgumentException("Order not found"));

        if (!"pending".equals(order.getStatus())) {
            throw new IllegalStateException("Order is not pending");
        }

        if (!"active".equalsIgnoreCase(driver.getAccountStatus())) {
            throw new IllegalStateException("Driver account is not active");
        }

        BidEntity bid = new BidEntity();
        bid.setOrder(order);
        bid.setDriver(driver);
        bid.setAmount(amount);
        bid.setStatus("PENDING");

        return bidRepository.save(bid);
    }

    @Transactional
    public BidEntity acceptBid(UUID bidId) {
        // SECURITY: Verify Order Ownership
        // Only the order sender (student) can accept a bid
        com.umdelivery.api.entity.UserEntity currentUser = currentUserService.requireUser();

        BidEntity bid = bidRepository.findById(bidId)
                .orElseThrow(() -> new IllegalArgumentException("Bid not found"));

        if (!"PENDING".equals(bid.getStatus())) {
            throw new IllegalStateException("Bid is not pending");
        }

        OrderEntity order = bid.getOrder();

        // Ownership Check
        if (order.getSender() == null || !order.getSender().getId().equals(currentUser.getId())) {
            // If admin, maybe allow? For now, strict ownership.
            if (!currentUserService.isAdmin()) {
                throw new SecurityException("You do not own this order");
            }
        }

        if (!"pending".equals(order.getStatus())) {
            throw new IllegalStateException("Order is no longer pending");
        }

        // Use OrderAssignmentService for atomic assignment (Optimistic Locking)
        // This handles path finding, driver status update, etc.
        orderAssignmentService.assignOrder(order.getId(), bid.getDriver().getId());

        // Update this bid status
        bid.setStatus("ACCEPTED");
        bidRepository.save(bid);

        // Reject other bids for this order
        List<BidEntity> otherBids = bidRepository.findByOrderId(order.getId());
        for (BidEntity other : otherBids) {
            if (!other.getId().equals(bid.getId()) && "PENDING".equals(other.getStatus())) {
                other.setStatus("REJECTED");
                bidRepository.save(other);
            }
        }

        // Update order offer price to the bid amount
        order.setOfferPrice(bid.getAmount());
        orderRepository.save(order);

        return bid;
    }

    @Transactional
    public BidEntity rejectBid(UUID bidId) {
        // SECURITY: Verify Order Ownership
        com.umdelivery.api.entity.UserEntity currentUser = currentUserService.requireUser();

        BidEntity bid = bidRepository.findById(bidId)
                .orElseThrow(() -> new IllegalArgumentException("Bid not found"));

        OrderEntity order = bid.getOrder();
        if (order.getSender() == null || !order.getSender().getId().equals(currentUser.getId())) {
            if (!currentUserService.isAdmin()) {
                throw new SecurityException("You do not own this order");
            }
        }

        if (!"PENDING".equals(bid.getStatus())) {
            throw new IllegalStateException("Bid is not pending");
        }

        bid.setStatus("REJECTED");
        return bidRepository.save(bid);
    }

    @Transactional
    public void rejectAllPendingBidsForOrder(UUID orderId) {
        // This is primarily called by System (OrderController.assignOrder) or internal
        // logic
        // If exposed ref endpoint, would need security check.
        // Currently called by OrderController (secure) and direct system calls.
        List<BidEntity> bids = bidRepository.findByOrderId(orderId);
        for (BidEntity bid : bids) {
            if ("PENDING".equals(bid.getStatus())) {
                bid.setStatus("REJECTED");
                bidRepository.save(bid);
            }
        }
    }
}
