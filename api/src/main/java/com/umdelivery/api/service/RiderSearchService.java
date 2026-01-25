package com.umdelivery.api.service;

import com.umdelivery.api.entity.DriverEntity;
import com.umdelivery.api.repository.DriverRepository;
import com.umdelivery.core.ds.MyHashMap;
import jakarta.annotation.PostConstruct;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.util.Optional;
import java.util.UUID;

/**
 * Service for rider ID lookup using custom MyHashMap.
 * Provides O(1) lookup by rider ID (R-XXXXX format).
 */
@Service
public class RiderSearchService {
    private static final Logger log = LoggerFactory.getLogger(RiderSearchService.class);

    private final DriverRepository driverRepository;

    // Custom hash map for O(1) lookup
    private MyHashMap<String, UUID> riderIdToDriverId;

    public RiderSearchService(DriverRepository driverRepository) {
        this.driverRepository = driverRepository;
    }

    @PostConstruct
    public void init() {
        loadRiderIndex();
    }

    /**
     * Load or reload the rider ID index from database.
     */
    public void loadRiderIndex() {
        log.info("Building rider ID index...");
        this.riderIdToDriverId = new MyHashMap<>();

        // Load all drivers and index by riderId
        for (DriverEntity driver : driverRepository.findAllWithLocation()) {
            if (driver.getRiderId() != null) {
                riderIdToDriverId.put(driver.getRiderId(), driver.getId());
            }
        }

        log.info("Rider ID index built: {} entries", riderIdToDriverId.size());
    }

    /**
     * Find driver by rider ID using custom hash map.
     * 
     * @param riderId The rider ID (R-XXXXX format)
     * @return Optional containing the driver if found
     */
    public Optional<DriverEntity> findByRiderId(String riderId) {
        if (riderId == null || riderId.isBlank()) {
            return Optional.empty();
        }

        // Normalize to uppercase
        String normalized = riderId.toUpperCase().trim();

        // Check map first
        UUID driverId = riderIdToDriverId.get(normalized);
        if (driverId != null) {
            return driverRepository.findById(driverId);
        }

        // Fallback to DB lookup (in case index is stale)
        Optional<DriverEntity> fromDb = driverRepository.findByRiderId(normalized);
        if (fromDb.isPresent()) {
            // Update index
            riderIdToDriverId.put(normalized, fromDb.get().getId());
        }

        return fromDb;
    }

    /**
     * Register a new driver in the index.
     * Call this when a new driver is created or approved.
     */
    public void registerDriver(DriverEntity driver) {
        if (driver != null && driver.getRiderId() != null) {
            riderIdToDriverId.put(driver.getRiderId(), driver.getId());
        }
    }

    /**
     * Remove a driver from the index.
     */
    public void unregisterDriver(String riderId) {
        if (riderId != null) {
            riderIdToDriverId.remove(riderId);
        }
    }

    /**
     * Get the size of the index.
     */
    public int getIndexSize() {
        return riderIdToDriverId != null ? riderIdToDriverId.size() : 0;
    }
}
