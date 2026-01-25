package com.umdelivery.api.entity;

import jakarta.persistence.*;
import java.time.OffsetDateTime;
import java.util.UUID;

/**
 * JPA entity for drivers (formerly riders).
 */
@Entity
@Table(name = "drivers")
public class DriverEntity { // Removed implements UserDetails

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "driver_code", unique = true, nullable = false)
    private String driverCode;

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false, unique = true)
    private UserEntity user;

    // Delegated to UserEntity
    // private String name;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "current_location_id")
    private LocationEntity currentLocation;

    @Column(nullable = false)
    private String status = "available";

    @Column(nullable = false)
    private String accountStatus = "pending"; // pending, active, rejected, banned

    @Column(name = "plate_number")
    private String plateNumber;

    @Column(name = "vehicle_type")
    private String vehicleType; // motorcycle, car, van

    @Column(name = "max_capacity")
    private Integer maxCapacity = 1;

    @Column(name = "current_load")
    private Integer currentLoad = 0;

    @Column(name = "vehicle_papers", columnDefinition = "TEXT")
    private String vehiclePapers;

    @Column(name = "vehicle_photo_url", columnDefinition = "TEXT")
    private String vehiclePhotoUrl;

    @Column(name = "has_carrier_bag")
    private Boolean hasCarrierBag = false;

    @Column(name = "created_at")
    private OffsetDateTime createdAt;

    @Version
    private Long version;

    // Legacy fields removed from entity (handled by DB migration)
    // private String email;
    // private String phone;
    // private String password;

    @Column(name = "pending_update_json", columnDefinition = "TEXT")
    private String pendingUpdateJson;

    @Column(name = "rider_id", unique = true, nullable = false, length = 10)
    private String riderId;

    @PrePersist
    protected void onCreate() {
        createdAt = OffsetDateTime.now();
    }

    // Getters and Setters
    public UUID getId() {
        return id;
    }

    public void setId(UUID id) {
        this.id = id;
    }

    public String getDriverCode() {
        return driverCode;
    }

    public void setDriverCode(String driverCode) {
        this.driverCode = driverCode;
    }

    public String getName() {
        return user != null ? user.getFullName() : null;
    }

    public void setName(String name) {
        // No-op or throw exception? Ideally no-op for backward compat if anyone calls
        // it
        // ignoring update.
        // Or strictly: if user exists, update user? For now, read-only via driver.
    }

    public LocationEntity getCurrentLocation() {
        return currentLocation;
    }

    public void setCurrentLocation(LocationEntity currentLocation) {
        this.currentLocation = currentLocation;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public String getAccountStatus() {
        return accountStatus;
    }

    public void setAccountStatus(String accountStatus) {
        this.accountStatus = accountStatus;
    }

    public String getPlateNumber() {
        return plateNumber;
    }

    public void setPlateNumber(String plateNumber) {
        this.plateNumber = plateNumber;
    }

    public String getVehicleType() {
        return vehicleType;
    }

    public void setVehicleType(String vehicleType) {
        this.vehicleType = vehicleType;
    }

    public Integer getMaxCapacity() {
        return maxCapacity;
    }

    public void setMaxCapacity(Integer maxCapacity) {
        this.maxCapacity = maxCapacity;
    }

    public Integer getCurrentLoad() {
        return currentLoad;
    }

    public void setCurrentLoad(Integer currentLoad) {
        this.currentLoad = currentLoad;
    }

    public String getVehiclePapers() {
        return vehiclePapers;
    }

    public void setVehiclePapers(String vehiclePapers) {
        this.vehiclePapers = vehiclePapers;
    }

    public String getEmail() {
        return user != null ? user.getEmail() : null;
    }

    public void setEmail(String email) {
        // No-op
    }

    public String getPhone() {
        return user != null ? user.getPhone() : null;
    }

    public void setPhone(String phone) {
        // No-op
    }

    public OffsetDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(OffsetDateTime createdAt) {
        this.createdAt = createdAt;
    }

    public String getVehiclePhotoUrl() {
        return vehiclePhotoUrl;
    }

    public void setVehiclePhotoUrl(String vehiclePhotoUrl) {
        this.vehiclePhotoUrl = vehiclePhotoUrl;
    }

    public Boolean getHasCarrierBag() {
        return hasCarrierBag;
    }

    public void setHasCarrierBag(Boolean hasCarrierBag) {
        this.hasCarrierBag = hasCarrierBag;
    }

    public String getPassword() {
        return user != null ? user.getPasswordHash() : null;
    }

    public void setPassword(String password) {
        // No-op: Password change should go through UserService
    }

    public UserEntity getUser() {
        return user;
    }

    public void setUser(UserEntity user) {
        this.user = user;
    }

    public String getPendingUpdateJson() {
        return pendingUpdateJson;
    }

    public void setPendingUpdateJson(String pendingUpdateJson) {
        this.pendingUpdateJson = pendingUpdateJson;
    }

    public String getRiderId() {
        return riderId;
    }

    public void setRiderId(String riderId) {
        this.riderId = riderId;
    }

    // UserDetails Implementation REMOVED
    // DriverEntity is no longer a Principal. UserEntity is the Principal.

    @Override
    public boolean equals(Object o) {
        if (this == o)
            return true;
        if (o == null || getClass() != o.getClass())
            return false;
        DriverEntity that = (DriverEntity) o;
        return id != null && id.equals(that.id);
    }

    @Override
    public int hashCode() {
        return getClass().hashCode();
    }
}
