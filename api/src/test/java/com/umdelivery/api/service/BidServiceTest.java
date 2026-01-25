package com.umdelivery.api.service;

import com.umdelivery.api.entity.BidEntity;
import com.umdelivery.api.entity.DriverEntity;
import com.umdelivery.api.entity.OrderEntity;
import com.umdelivery.api.entity.UserEntity;
import com.umdelivery.api.repository.BidRepository;
import com.umdelivery.api.repository.DriverRepository;
import com.umdelivery.api.repository.OrderRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

/**
 * Unit tests for BidService.
 * Tests bidding logic in isolation using Mockito.
 */
@ExtendWith(MockitoExtension.class)
class BidServiceTest {

    @Mock
    private BidRepository bidRepository;

    @Mock
    private OrderRepository orderRepository;

    @Mock
    private DriverRepository driverRepository;

    @Mock
    private PersistenceService persistenceService;

    @Mock
    private CurrentUserService currentUserService;

    @Mock
    private OrderAssignmentService orderAssignmentService;

    @InjectMocks
    private BidService bidService;

    private OrderEntity pendingOrder;
    private DriverEntity activeDriver;
    private UserEntity orderOwner;
    private BidEntity pendingBid;

    @BeforeEach
    void setUp() {
        // Setup order owner (sender)
        orderOwner = new UserEntity();
        orderOwner.setId(UUID.randomUUID());
        orderOwner.setEmail("sender@um.edu");
        orderOwner.setRole("SENDER");

        // Setup test order
        pendingOrder = new OrderEntity();
        pendingOrder.setId(UUID.randomUUID());
        pendingOrder.setStatus("pending");
        pendingOrder.setSender(orderOwner);

        // Setup test driver
        activeDriver = new DriverEntity();
        activeDriver.setId(UUID.randomUUID());
        activeDriver.setDriverCode("DR-TEST001");
        activeDriver.setAccountStatus("active");
        activeDriver.setStatus("available");

        // Setup test bid
        pendingBid = new BidEntity();
        pendingBid.setId(UUID.randomUUID());
        pendingBid.setOrder(pendingOrder);
        pendingBid.setDriver(activeDriver);
        pendingBid.setAmount(15.00);
        pendingBid.setStatus("PENDING");
    }

    @Test
    @DisplayName("placeBid: Successfully places bid on pending order")
    void placeBid_Success() {
        // Arrange
        when(currentUserService.requireDriver()).thenReturn(activeDriver);
        when(orderRepository.findById(pendingOrder.getId())).thenReturn(Optional.of(pendingOrder));
        when(bidRepository.save(any(BidEntity.class))).thenAnswer(inv -> {
            BidEntity bid = inv.getArgument(0);
            bid.setId(UUID.randomUUID());
            return bid;
        });

        // Act
        BidEntity result = bidService.placeBid(pendingOrder.getId(), 15.00);

        // Assert
        assertNotNull(result);
        assertEquals(pendingOrder, result.getOrder());
        assertEquals(activeDriver, result.getDriver());
        assertEquals(15.00, result.getAmount());
        assertEquals("PENDING", result.getStatus());
        verify(bidRepository).save(any(BidEntity.class));
    }

    @Test
    @DisplayName("placeBid: Throws exception when order is not pending")
    void placeBid_OrderNotPending_ThrowsException() {
        // Arrange
        pendingOrder.setStatus("assigned");
        when(currentUserService.requireDriver()).thenReturn(activeDriver);
        when(orderRepository.findById(pendingOrder.getId())).thenReturn(Optional.of(pendingOrder));

        // Act & Assert
        IllegalStateException exception = assertThrows(IllegalStateException.class,
                () -> bidService.placeBid(pendingOrder.getId(), 15.00));

        assertTrue(exception.getMessage().contains("not pending"));
        verify(bidRepository, never()).save(any());
    }

    @Test
    @DisplayName("placeBid: Throws exception when driver is inactive")
    void placeBid_DriverInactive_ThrowsException() {
        // Arrange
        activeDriver.setAccountStatus("suspended");
        when(currentUserService.requireDriver()).thenReturn(activeDriver);
        when(orderRepository.findById(pendingOrder.getId())).thenReturn(Optional.of(pendingOrder));

        // Act & Assert
        IllegalStateException exception = assertThrows(IllegalStateException.class,
                () -> bidService.placeBid(pendingOrder.getId(), 15.00));

        assertTrue(exception.getMessage().contains("not active"));
        verify(bidRepository, never()).save(any());
    }

    @Test
    @DisplayName("acceptBid: Successfully accepts bid as order owner")
    void acceptBid_AsOwner_Success() {
        // Arrange
        when(currentUserService.requireUser()).thenReturn(orderOwner);

        when(bidRepository.findById(pendingBid.getId())).thenReturn(Optional.of(pendingBid));
        when(bidRepository.findByOrderId(pendingOrder.getId())).thenReturn(new ArrayList<>());
        when(bidRepository.save(any(BidEntity.class))).thenAnswer(inv -> inv.getArgument(0));
        when(orderRepository.save(any(OrderEntity.class))).thenAnswer(inv -> inv.getArgument(0));

        // Act
        BidEntity result = bidService.acceptBid(pendingBid.getId());

        // Assert
        assertNotNull(result);
        assertEquals("ACCEPTED", result.getStatus());
        verify(orderAssignmentService).assignOrder(pendingOrder.getId(), activeDriver.getId());
        verify(bidRepository).save(pendingBid);
    }

    @Test
    @DisplayName("acceptBid: Throws SecurityException when non-owner tries to accept")
    void acceptBid_AsNonOwner_ThrowsException() {
        // Arrange
        UserEntity nonOwner = new UserEntity();
        nonOwner.setId(UUID.randomUUID());
        nonOwner.setEmail("other@um.edu");

        when(currentUserService.requireUser()).thenReturn(nonOwner);
        when(currentUserService.isAdmin()).thenReturn(false);
        when(bidRepository.findById(pendingBid.getId())).thenReturn(Optional.of(pendingBid));

        // Act & Assert
        SecurityException exception = assertThrows(SecurityException.class,
                () -> bidService.acceptBid(pendingBid.getId()));

        assertTrue(exception.getMessage().contains("do not own"));
        verify(orderAssignmentService, never()).assignOrder(any(), any());
    }

    @Test
    @DisplayName("acceptBid: Admin can accept bids on behalf of sender")
    void acceptBid_AsAdmin_Success() {
        // Arrange
        UserEntity adminUser = new UserEntity();
        adminUser.setId(UUID.randomUUID());
        adminUser.setRole("ADMIN");

        when(currentUserService.requireUser()).thenReturn(adminUser);
        when(currentUserService.isAdmin()).thenReturn(true);
        when(bidRepository.findById(pendingBid.getId())).thenReturn(Optional.of(pendingBid));
        when(bidRepository.findByOrderId(pendingOrder.getId())).thenReturn(new ArrayList<>());
        when(bidRepository.save(any(BidEntity.class))).thenAnswer(inv -> inv.getArgument(0));
        when(orderRepository.save(any(OrderEntity.class))).thenAnswer(inv -> inv.getArgument(0));

        // Act
        BidEntity result = bidService.acceptBid(pendingBid.getId());

        // Assert
        assertEquals("ACCEPTED", result.getStatus());
        verify(orderAssignmentService).assignOrder(pendingOrder.getId(), activeDriver.getId());
    }

    @Test
    @DisplayName("rejectBid: Successfully rejects bid as order owner")
    void rejectBid_AsOwner_Success() {
        // Arrange
        when(currentUserService.requireUser()).thenReturn(orderOwner);

        when(bidRepository.findById(pendingBid.getId())).thenReturn(Optional.of(pendingBid));
        when(bidRepository.save(any(BidEntity.class))).thenAnswer(inv -> inv.getArgument(0));

        // Act
        BidEntity result = bidService.rejectBid(pendingBid.getId());

        // Assert
        assertEquals("REJECTED", result.getStatus());
        verify(bidRepository).save(pendingBid);
    }

    @Test
    @DisplayName("rejectBid: Throws exception when bid is not pending")
    void rejectBid_BidNotPending_ThrowsException() {
        // Arrange
        pendingBid.setStatus("ACCEPTED");
        when(currentUserService.requireUser()).thenReturn(orderOwner);

        when(bidRepository.findById(pendingBid.getId())).thenReturn(Optional.of(pendingBid));

        // Act & Assert
        IllegalStateException exception = assertThrows(IllegalStateException.class,
                () -> bidService.rejectBid(pendingBid.getId()));

        assertTrue(exception.getMessage().contains("not pending"));
    }

    @Test
    @DisplayName("rejectAllPendingBidsForOrder: Rejects all pending bids")
    void rejectAllPendingBidsForOrder_Success() {
        // Arrange
        BidEntity anotherBid = new BidEntity();
        anotherBid.setId(UUID.randomUUID());
        anotherBid.setStatus("PENDING");

        List<BidEntity> bids = new ArrayList<>();
        bids.add(pendingBid);
        bids.add(anotherBid);

        when(bidRepository.findByOrderId(pendingOrder.getId())).thenReturn(bids);
        when(bidRepository.save(any(BidEntity.class))).thenAnswer(inv -> inv.getArgument(0));

        // Act
        bidService.rejectAllPendingBidsForOrder(pendingOrder.getId());

        // Assert
        assertEquals("REJECTED", pendingBid.getStatus());
        assertEquals("REJECTED", anotherBid.getStatus());
        verify(bidRepository, times(2)).save(any(BidEntity.class));
    }
}
