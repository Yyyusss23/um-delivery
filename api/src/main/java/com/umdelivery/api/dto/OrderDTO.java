package com.umdelivery.api.dto;

import java.time.OffsetDateTime;
import java.util.UUID;

public class OrderDTO {
    private UUID id;
    private String orderCode;
    private String studentName;
    private LocationDTO pickupLocation;
    private LocationDTO deliveryLocation;
    private Integer priority;
    private String description;
    private Boolean requiresCare;
    private Double offerPrice;
    private String status;
    private DriverDTO assignedDriver;
    private Long orderTime;
    private OffsetDateTime createdAt;
    private OffsetDateTime updatedAt;

    public OrderDTO() {
    }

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

    public LocationDTO getPickupLocation() {
        return pickupLocation;
    }

    public void setPickupLocation(LocationDTO pickupLocation) {
        this.pickupLocation = pickupLocation;
    }

    public LocationDTO getDeliveryLocation() {
        return deliveryLocation;
    }

    public void setDeliveryLocation(LocationDTO deliveryLocation) {
        this.deliveryLocation = deliveryLocation;
    }

    public Integer getPriority() {
        return priority;
    }

    public void setPriority(Integer priority) {
        this.priority = priority;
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

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public DriverDTO getAssignedDriver() {
        return assignedDriver;
    }

    public void setAssignedDriver(DriverDTO assignedDriver) {
        this.assignedDriver = assignedDriver;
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
}
