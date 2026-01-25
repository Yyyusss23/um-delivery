package com.umdelivery.api.entity;

import jakarta.persistence.*;
import java.time.OffsetDateTime;
import java.util.Collection;
import java.util.UUID;
import org.springframework.security.core.userdetails.UserDetails;

/**
 * JPA entity for drivers (formerly riders).
 */
@Entity
@Table(name = "drivers")
public class DriverEntity implements UserDetails {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "driver_code", unique = true, nullable = false)
    private String driverCode;

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id")
    private UserEntity user;

    @Column(nullable = false)
    private String name;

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

    @Column(name = "email")
    private String email;

    @Column(name = "phone")
    private String phone;

    @Column(name = "vehicle_photo_url", columnDefinition = "TEXT")
    private String vehiclePhotoUrl;

    @Column(name = "has_carrier_bag")
    private Boolean hasCarrierBag = false;

    @Column(name = "created_at")
    private OffsetDateTime createdAt;

    @Column(name = "password")
    private String password;

    @Column(name = "pending_update_json", columnDefinition = "TEXT")
    private String pendingUpdateJson;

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
        return name;
    }

    public void setName(String name) {
        this.name = name;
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
        return password;
    }

    public void setPassword(String password) {
        this.password = password;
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

    // UserDetails Implementation
    @Transient // Not a DB column
    public Collection<? extends org.springframework.security.core.GrantedAuthority> getAuthorities() {
        return java.util.List.of(new org.springframework.security.core.authority.SimpleGrantedAuthority("ROLE_DRIVER"));
    }

    @Transient
    public String getUsername() {
        return email;
    }

    @Transient
    public boolean isAccountNonExpired() {
        return true;
    }

    @Transient
    public boolean isAccountNonLocked() {
        return !"banned".equals(accountStatus);
    }

    @Transient
    public boolean isCredentialsNonExpired() {
        return true;
    }

    @Transient
    public boolean isEnabled() {
        // Only allow login if active or pending (pending might need to check status
        // page, but usually allowed to login to see status)
        // Let's rely on Controller logic for pending checks if needed. For Auth, basic
        // validity is fine.
        return !"banned".equals(accountStatus) && !"rejected".equals(accountStatus);
    }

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
