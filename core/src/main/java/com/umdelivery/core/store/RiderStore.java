package com.umdelivery.core.store;

import com.umdelivery.core.model.Rider;
import com.umdelivery.core.model.RiderStatus;
import java.util.*;

/**
 * Store for managing riders.
 * 
 * Data Structure: HashMap<String, Rider>
 * - O(1) lookup by rider ID
 */
public class RiderStore {
    private final HashMap<String, Rider> ridersById;

    public RiderStore() {
        this.ridersById = new HashMap<>();
    }

    /**
     * Add a new rider.
     * Time: O(1) average
     */
    public void addRider(Rider rider) {
        ridersById.put(rider.getRiderId(), rider);
    }

    /**
     * Get rider by ID.
     * Time: O(1) average
     */
    public Rider getRiderById(String riderId) {
        return ridersById.get(riderId);
    }

    /**
     * Get all riders.
     */
    public Collection<Rider> getAllRiders() {
        return ridersById.values();
    }

    /**
     * Get available riders.
     * Time: O(n) where n = number of riders
     */
    public List<Rider> getAvailableRiders() {
        List<Rider> available = new ArrayList<>();
        for (Rider rider : ridersById.values()) {
            if (rider.getStatus() == RiderStatus.AVAILABLE) {
                available.add(rider);
            }
        }
        return available;
    }

    /**
     * Check if a rider exists.
     */
    public boolean hasRider(String riderId) {
        return ridersById.containsKey(riderId);
    }

    /**
     * Get count of all riders.
     */
    public int getRiderCount() {
        return ridersById.size();
    }

    /**
     * Get count of available riders.
     */
    public int getAvailableCount() {
        int count = 0;
        for (Rider rider : ridersById.values()) {
            if (rider.getStatus() == RiderStatus.AVAILABLE) {
                count++;
            }
        }
        return count;
    }
}
