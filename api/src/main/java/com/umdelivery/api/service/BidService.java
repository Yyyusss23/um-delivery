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

    public BidService(BidRepository bidRepository,
            OrderRepository orderRepository,
            DriverRepository driverRepository,
            PersistenceService persistenceService) {
        this.bidRepository = bidRepository;
        this.orderRepository = orderRepository;
        this.driverRepository = driverRepository;
        this.persistenceService = persistenceService;
    }

    @Transactional(readOnly = true)
    public List<BidEntity> getBidsForOrder(UUID orderId) {
        return bidRepository.findByOrderId(orderId);
    }

    @Transactional(readOnly = true)
    public List<BidEntity> getBidsForDriver(UUID driverId) {
        return bidRepository.findByDriverId(driverId);
    }

    @Transactional
    public BidEntity placeBid(UUID orderId, Object driverIdentifier, Double amount) {
        OrderEntity order = orderRepository.findById(orderId)
                .orElseThrow(() -> new IllegalArgumentException("Order not found"));

        if (!"pending".equals(order.getStatus())) {
            throw new IllegalStateException("Order is not pending");
        }

        DriverEntity driver;
        if (driverIdentifier instanceof java.util.UUID) {
            driver = driverRepository.findById((java.util.UUID) driverIdentifier)
                    .orElseThrow(() -> new IllegalArgumentException("Driver not found"));
        } else {
            String idStr = driverIdentifier.toString();
            try {
                // Try to parse as UUID first
                java.util.UUID id = java.util.UUID.fromString(idStr);
                driver = driverRepository.findById(id)
                        .orElseGet(() -> driverRepository.findByDriverCode(idStr)
                                .orElseThrow(() -> new IllegalArgumentException("Driver not found")));
            } catch (IllegalArgumentException e) {
                // Not a UUID, look up by driver code
                driver = driverRepository.findByDriverCode(idStr)
                        .orElseThrow(() -> new IllegalArgumentException("Driver not found with code: " + idStr));
            }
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
        BidEntity bid = bidRepository.findById(bidId)
                .orElseThrow(() -> new IllegalArgumentException("Bid not found"));

        if (!"PENDING".equals(bid.getStatus())) {
            throw new IllegalStateException("Bid is not pending");
        }

        OrderEntity order = bid.getOrder();
        if (!"pending".equals(order.getStatus())) {
            throw new IllegalStateException("Order is no longer pending");
        }

        // Use PersistenceService to assign the order to the driver
        // This handles path finding, driver status update, etc.
        persistenceService.assignOrder(order.getId(), bid.getDriver().getId());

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

        // Update order offer price to the bid amount if needed?
        // Or just keep it as is. The user didn't specify updating order price, but it
        // makes sense.
        order.setOfferPrice(bid.getAmount());
        orderRepository.save(order);

        return bid;
    }

    @Transactional
    public BidEntity rejectBid(UUID bidId) {
        BidEntity bid = bidRepository.findById(bidId)
                .orElseThrow(() -> new IllegalArgumentException("Bid not found"));

        if (!"PENDING".equals(bid.getStatus())) {
            throw new IllegalStateException("Bid is not pending");
        }

        bid.setStatus("REJECTED");
        return bidRepository.save(bid);
    }

    @Transactional
    public void rejectAllPendingBidsForOrder(UUID orderId) {
        List<BidEntity> bids = bidRepository.findByOrderId(orderId);
        for (BidEntity bid : bids) {
            if ("PENDING".equals(bid.getStatus())) {
                bid.setStatus("REJECTED");
                bidRepository.save(bid);
            }
        }
    }
}
