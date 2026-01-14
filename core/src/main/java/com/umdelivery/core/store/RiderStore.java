package com.umdelivery.core.store;

import com.umdelivery.core.ds.MyHashMap;
import com.umdelivery.core.ds.MyLinkedList;
import com.umdelivery.core.model.Rider;
import com.umdelivery.core.model.RiderStatus;

/**
 * Store for managing riders.
 * 
 * REWRITTEN: strict no-library implementation.
 * 
 * Data Structure: MyHashMap<String, Rider>
 */
public class RiderStore {
    private final MyHashMap<String, Rider> ridersById;

    public RiderStore() {
        this.ridersById = new MyHashMap<>();
    }

    public void addRider(Rider rider) {
        ridersById.put(rider.getRiderId(), rider);
    }

    public Rider getRiderById(String riderId) {
        return ridersById.get(riderId);
    }

    public MyLinkedList<Rider> getAllRiders() {
        return ridersById.values();
    }

    public MyLinkedList<Rider> getAvailableRiders() {
        MyLinkedList<Rider> available = new MyLinkedList<>();
        // Iterate over values in custom map
        // MyHashMap needs to expose values/entries
        for (MyHashMap.Entry<String, Rider> entry : ridersById.entrySet()) {
            Rider rider = entry.getValue();
            if (rider.getStatus() == RiderStatus.AVAILABLE) {
                available.addLast(rider);
            }
        }
        return available;
    }

    public boolean hasRider(String riderId) {
        return ridersById.containsKey(riderId);
    }

    public int getRiderCount() {
        return ridersById.size();
    }
}
