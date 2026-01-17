package com.umdelivery.api.dto;

import com.umdelivery.api.entity.UserEntity;
import java.util.UUID;

public class UserDto {
    private UUID id;
    private String email;
    private String name;
    private String role;

    // Driver specific fields
    private UUID driverId;
    private String driverCode;
    private String status;
    private String vehicleType;
    private String plateNumber;

    public UserDto(UserEntity user) {
        this.id = user.getId();
        this.email = user.getEmail();
        this.name = user.getFullName();
        this.role = user.getRole();
    }

    // Getters and Setters
    public UUID getId() {
        return id;
    }

    public void setId(UUID id) {
        this.id = id;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getRole() {
        return role;
    }

    public void setRole(String role) {
        this.role = role;
    }

    public UUID getDriverId() {
        return driverId;
    }

    public void setDriverId(UUID driverId) {
        this.driverId = driverId;
    }

    public String getDriverCode() {
        return driverCode;
    }

    public void setDriverCode(String driverCode) {
        this.driverCode = driverCode;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public String getVehicleType() {
        return vehicleType;
    }

    public void setVehicleType(String vehicleType) {
        this.vehicleType = vehicleType;
    }

    public String getPlateNumber() {
        return plateNumber;
    }

    public void setPlateNumber(String plateNumber) {
        this.plateNumber = plateNumber;
    }
}
