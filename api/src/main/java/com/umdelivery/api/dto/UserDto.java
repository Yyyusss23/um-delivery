package com.umdelivery.api.dto;

import java.util.UUID;

public class UserDTO {
    private UUID id;
    private String fullName;
    private String role;
    private String email; // Only for self or admin? Let's include for now as per current maps
    private String phone;

    // Optional Driver Fields (for /me context)
    private UUID driverId;
    private String driverCode;
    private String vehicleType;
    private String plateNumber;
    private String status;

    public UserDTO() {
    }

    public UserDTO(UUID id, String fullName, String role, String email, String phone) {
        this.id = id;
        this.fullName = fullName;
        this.role = role;
        this.email = email;
        this.phone = phone;
    }

    public UserDTO(com.umdelivery.api.entity.UserEntity user) {
        this.id = user.getId();
        this.fullName = user.getFullName();
        this.role = user.getRole();
        this.email = user.getEmail();
        this.phone = user.getPhone();
    }

    public UUID getId() {
        return id;
    }

    public void setId(UUID id) {
        this.id = id;
    }

    public String getFullName() {
        return fullName;
    }

    public void setFullName(String fullName) {
        this.fullName = fullName;
    }

    public String getRole() {
        return role;
    }

    public void setRole(String role) {
        this.role = role;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getPhone() {
        return phone;
    }

    public void setPhone(String phone) {
        this.phone = phone;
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

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }
}
