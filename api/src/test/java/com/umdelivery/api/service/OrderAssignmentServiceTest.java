package com.umdelivery.api.service;

import com.umdelivery.api.entity.DriverEntity;
import com.umdelivery.api.entity.OrderEntity;
import com.umdelivery.api.entity.LocationEntity;
import com.umdelivery.api.repository.DispatchEventRepository;
import com.umdelivery.api.repository.DriverRepository;
import com.umdelivery.api.repository.LocationRepository;
import com.umdelivery.api.repository.OrderRepository;
import com.umdelivery.api.exception.DispatchBlockedException;
import com.umdelivery.core.graph.PathResult;
import com.umdelivery.core.ds.MyLinkedList;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.Mock;
import org.mockito.MockitoAnnotations;

import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class OrderAssignmentServiceTest {

    @Mock
    private OrderRepository orderRepository;
    @Mock
    private DriverRepository driverRepository;
    @Mock
    private DispatchEventRepository dispatchEventRepository;
    @Mock
    private LocationRepository locationRepository;
    @Mock
    private GraphRoutingService graphRoutingService;
    @Mock
    private ObjectMapper objectMapper;

    private OrderAssignmentService service;

    @BeforeEach
    void setUp() {
        MockitoAnnotations.openMocks(this);
        service = new OrderAssignmentService(orderRepository, driverRepository,
                dispatchEventRepository, locationRepository, graphRoutingService, objectMapper);

        // Default mock behavior - return accessible path
        // Note: Default is empty path (unreachable), preventing false positives in
        // other tests
        PathResult defaultPath = new PathResult(new MyLinkedList<>(), -1);
    }

    @Test
    void assignOrder_failsWhenDriverBusy() {
        UUID orderId = UUID.randomUUID();
        UUID driverId = UUID.randomUUID();

        OrderEntity order = new OrderEntity();
        order.setStatus("pending");
        // FIX: Ensure locations are set so we hit the busy check, not location check
        LocationEntity locA = new LocationEntity();
        locA.setCode("A");
        LocationEntity locB = new LocationEntity();
        locB.setCode("B");
        order.setPickupLocation(locA);
        order.setDeliveryLocation(locB);

        DriverEntity driver = new DriverEntity();
        driver.setAccountStatus("active");

        when(orderRepository.findById(orderId)).thenReturn(Optional.of(order));
        when(driverRepository.findById(driverId)).thenReturn(Optional.of(driver));

        // Mock active count >= 3
        when(orderRepository.countActiveByDriverId(driverId)).thenReturn(3);

        DispatchBlockedException ex = assertThrows(DispatchBlockedException.class, () -> {
            service.assignOrder(orderId, driverId);
        });
        assertEquals("MAX_ACTIVE_ORDERS", ex.getReason());
        assertEquals(3, ex.getValue());
        assertEquals(3, ex.getLimit());
    }

    @Test
    void assignOrder_failsWhenCapacityExceeded() {
        UUID orderId = UUID.randomUUID();
        UUID driverId = UUID.randomUUID();

        OrderEntity order = new OrderEntity();
        order.setStatus("pending");
        // Ensure locations are set
        LocationEntity locA = new LocationEntity();
        locA.setCode("A");
        LocationEntity locB = new LocationEntity();
        locB.setCode("B");
        order.setPickupLocation(locA);
        order.setDeliveryLocation(locB);

        DriverEntity driver = new DriverEntity();
        driver.setAccountStatus("active");
        driver.setCurrentLoad(5);
        driver.setMaxCapacity(5); // Load >= Capacity

        when(orderRepository.findById(orderId)).thenReturn(Optional.of(order));
        when(driverRepository.findById(driverId)).thenReturn(Optional.of(driver));
        // Mock active count OK
        when(orderRepository.countActiveByDriverId(driverId)).thenReturn(1);

        DispatchBlockedException ex = assertThrows(DispatchBlockedException.class, () -> {
            service.assignOrder(orderId, driverId);
        });
        assertEquals("MAX_CAPACITY", ex.getReason());
        assertEquals(5, ex.getValue());
        assertEquals(5, ex.getLimit());
    }

    @Test
    void assignOrder_succeedsWhenDriverAvailable() {
        UUID orderId = UUID.randomUUID();
        UUID driverId = UUID.randomUUID();

        // Distinct Locations: Driver at C, Pickup at A, Delivery at B
        LocationEntity locC = new LocationEntity();
        locC.setCode("C");
        LocationEntity locA = new LocationEntity();
        locA.setCode("A");
        LocationEntity locB = new LocationEntity();
        locB.setCode("B");

        OrderEntity order = new OrderEntity();
        order.setId(orderId); // Set ID
        order.setStatus("pending");
        order.setPickupLocation(locA);
        order.setDeliveryLocation(locB);

        DriverEntity driver = new DriverEntity();
        driver.setId(driverId); // Set ID
        driver.setAccountStatus("active");
        driver.setCurrentLocation(locC);
        driver.setMaxCapacity(5);
        driver.setCurrentLoad(0);
        driver.setRiderId("R-12345");

        when(orderRepository.findById(orderId)).thenReturn(Optional.of(order));
        when(driverRepository.findById(driverId)).thenReturn(Optional.of(driver));

        // Mock active count < 3
        when(orderRepository.countActiveByDriverId(driverId)).thenReturn(2);
        // Mock save
        when(orderRepository.save(any())).thenReturn(order);

        // Mock Graph Routing specific path
        // FIX: Must provide a non-empty path for isReachable() to be true
        MyLinkedList<String> path = new MyLinkedList<>();
        path.addLast("C");
        path.addLast("A");
        path.addLast("B");
        PathResult mockResult = new PathResult(path, 250);
        doReturn(mockResult).when(graphRoutingService).findPathThroughWaypoints(any());

        try {
            PathResult result = service.assignOrder(orderId, driverId);
            assertNotNull(result);
            assertTrue(result.isReachable());
        } catch (Exception e) {
            e.printStackTrace();
            fail("Should not throw: " + e.getMessage());
        }
    }
}
