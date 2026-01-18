package com.umdelivery.api.entity;

import jakarta.persistence.*;
import org.hibernate.annotations.UpdateTimestamp;
import java.time.OffsetDateTime;
import java.util.UUID;

/**
 * JPA entity for orders.
 */
@Entity
@Table(name = "orders")
public class OrderEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "order_code", unique = true, nullable = false)
    private String orderCode;

    @Column(name = "student_name", nullable = false)
    private String studentName;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "pickup_location_id", nullable = false)
    private LocationEntity pickupLocation;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "delivery_location_id", nullable = false)
    private LocationEntity deliveryLocation;

    @Column(nullable = false)
    private Integer priority = 2;

    @Column(nullable = false)
    private String status = "pending";

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "assigned_driver_id")
    private DriverEntity assignedDriver;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "sender_id")
    private UserEntity sender;

    @Column(name = "description")
    private String description;

    @Column(name = "requires_care")
    private Boolean requiresCare = false;

    @Column(name = "offer_price")
    private Double offerPrice;

    @Column(name = "order_time")
    private Long orderTime;

    @Column(name = "created_at")
    private OffsetDateTime createdAt;

    @UpdateTimestamp // Added @UpdateTimestamp
    @Column(name = "updated_at")
    private OffsetDateTime updatedAt;

    @Version
    @Column(name = "version")
    private Integer version; // Kept existing @Version field as Integer, assuming the 'Long' in the snippet
                             // was a mistake or alternative

    @PrePersist
    protected void onCreate() {
        createdAt = OffsetDateTime.now();
        updatedAt = OffsetDateTime.now();
        if (orderTime == null) {
            orderTime = System.currentTimeMillis();
        }
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = OffsetDateTime.now();
    }

    // Getters and Setters
    public UUID getId() {
        return id;
    }

    public void setId(UUID id) {
        this.id = id;
    }

    public String getOrderCode() {
        return orderCode;
    }

    public void setOrderCode(String orderCode) {
        this.orderCode = orderCode;
    }

    public String getStudentName() {
        return studentName;
    }

    public void setStudentName(String studentName) {
        this.studentName = studentName;
    }

    public LocationEntity getPickupLocation() {
        return pickupLocation;
    }

    public void setPickupLocation(LocationEntity pickupLocation) {
        this.pickupLocation = pickupLocation;
    }

    public LocationEntity getDeliveryLocation() {
        return deliveryLocation;
    }

    public void setDeliveryLocation(LocationEntity deliveryLocation) {
        this.deliveryLocation = deliveryLocation;
    }

    public Integer getPriority() {
        return priority;
    }

    public void setPriority(Integer priority) {
        this.priority = priority;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public DriverEntity getAssignedDriver() {
        return assignedDriver;
    }

    public void setAssignedDriver(DriverEntity assignedDriver) {
        this.assignedDriver = assignedDriver;
    }

    public UserEntity getSender() {
        return sender;
    }

    public void setSender(UserEntity sender) {
        this.sender = sender;
    }

    public Long getOrderTime() {
        return orderTime;
    }

    public void setOrderTime(Long orderTime) {
        this.orderTime = orderTime;
    }

    public OffsetDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(OffsetDateTime createdAt) {
        this.createdAt = createdAt;
    }

    public OffsetDateTime getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(OffsetDateTime updatedAt) {
        this.updatedAt = updatedAt;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public Boolean getRequiresCare() {
        return requiresCare;
    }

    public void setRequiresCare(Boolean requiresCare) {
        this.requiresCare = requiresCare;
    }

    public Double getOfferPrice() {
        return offerPrice;
    }

    public void setOfferPrice(Double offerPrice) {
        this.offerPrice = offerPrice;
    }
}
