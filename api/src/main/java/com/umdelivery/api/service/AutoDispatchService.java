package com.umdelivery.api.service;

import com.umdelivery.api.entity.OrderEntity;
import com.umdelivery.api.repository.OrderRepository;
import com.umdelivery.core.model.DeliveryOrder;
import com.umdelivery.core.model.Driver;
import com.umdelivery.core.model.DriverStatus;
import com.umdelivery.core.service.DispatchService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/**
 * Background service that automatically dispatches pending orders.
 * Runs periodically to find the best driver for each order.
 */
@Service
public class AutoDispatchService {

    private static final Logger log = LoggerFactory.getLogger(AutoDispatchService.class);

    private final OrderRepository orderRepository;
    private final PersistenceService persistenceService;

    public AutoDispatchService(OrderRepository orderRepository, PersistenceService persistenceService) {
        this.orderRepository = orderRepository;
        this.persistenceService = persistenceService;
    }

    // Run every 30 seconds
    @Scheduled(fixedRate = 30000)
    @Transactional
    public void dispatchPendingOrders() {
        // 1. Get all pending orders from DB
        List<OrderEntity> pendingOrders = orderRepository.findByStatus("pending");
        if (pendingOrders.isEmpty()) {
            return;
        }

        log.info("Auto-Dispatch: Found {} pending orders. Attempting to assign...", pendingOrders.size());

        // 2. Build core state (Graph, Drivers) from DB to get fresh locations
        // We rebuild this each run to ensure we have latest driver positions
        DispatchService dispatchService = persistenceService.buildDispatchServiceFromDb();

        int assignedCount = 0;

        for (OrderEntity entity : pendingOrders) {
            try {
                // Convert to Core model to use graph logic
                // explicit conversion or helper
                DeliveryOrder coreOrder = dispatchService.getOrderStore().getOrderById(entity.getId().toString());

                if (coreOrder == null) {
                    continue; // Should not happen if build worked
                }

                // 3. Find Best Driver
                Driver bestDriver = dispatchService.findBestDriverForOrder(coreOrder);

                if (bestDriver != null) {
                    // 4. Persist Assignment
                    // We use PersistenceService to save it properly with events
                    // Use persistenceId (UUID string) for DB lookup
                    String pid = bestDriver.getPersistenceId();
                    if (pid != null) {
                        persistenceService.assignOrder(entity.getId(), java.util.UUID.fromString(pid));
                        log.info("Auto-Dispatch: Assigned Order {} to Driver {} ({})",
                                entity.getOrderCode(), bestDriver.getName(), bestDriver.getCurrentLocationNode());
                        assignedCount++;

                        // Update in-memory status
                        bestDriver.setStatus(DriverStatus.DELIVERING);
                    } else {
                        log.warn("Auto-Dispatch: Best driver found but missing UUID persistenceId: "
                                + bestDriver.getDriverId());
                    }
                }
            } catch (Exception e) {
                log.error("Failed to auto-assign order " + entity.getOrderCode(), e);
            }
        }

        if (assignedCount > 0) {
            log.info("Auto-Dispatch cycle completed. Assigned {} orders.", assignedCount);
        }
    }
}
