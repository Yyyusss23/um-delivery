package com.umdelivery.core.store;

import com.umdelivery.core.ds.MyHashMap;
import com.umdelivery.core.ds.MyLinkedList;
import com.umdelivery.core.model.Driver; // Assuming this model will also be renamed/created
import com.umdelivery.core.model.DriverStatus;

/**
 * Store for managing drivers.
 * 
 * REWRITTEN: strict no-library implementation.
 * 
 * Data Structure: MyHashMap<String, Driver>
 */
public class DriverStore {
    private final MyHashMap<String, Driver> driversById;

    public DriverStore() {
        this.driversById = new MyHashMap<>();
    }

    public void addDriver(Driver driver) {
        driversById.put(driver.getDriverId(), driver);
    }

    public Driver getDriverById(String driverId) {
        return driversById.get(driverId);
    }

    public MyLinkedList<Driver> getAllDrivers() {
        return driversById.values();
    }

    public MyLinkedList<Driver> getAvailableDrivers() {
        MyLinkedList<Driver> available = new MyLinkedList<>();
        // Iterate over values in custom map
        for (MyHashMap.Entry<String, Driver> entry : driversById.entrySet()) {
            Driver driver = entry.getValue();
            if (driver.getStatus() == DriverStatus.AVAILABLE) {
                available.addLast(driver);
            }
        }
        return available;
    }

    public boolean hasDriver(String driverId) {
        return driversById.containsKey(driverId);
    }

    public int getDriverCount() {
        return driversById.size();
    }
}
