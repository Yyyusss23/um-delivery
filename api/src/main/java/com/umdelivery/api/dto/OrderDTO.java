package com.umdelivery.api.dto;

import java.time.OffsetDateTime;
import java.util.UUID;

public class OrderDTO {
    private UUID id;
    private String orderCode;
    private String studentName;
    private String pickupLocation;
    private String pickupLocationCode;
    private String deliveryLocation;
    private String deliveryLocationCode;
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

    public String getPickupLocation() {
        return pickupLocation;
    }

    public void setPickupLocation(String pickupLocation) {
        this.pickupLocation = pickupLocation;
    }

    public String getPickupLocationCode() {
        return pickupLocationCode;
    }

    public void setPickupLocationCode(String pickupLocationCode) {
        this.pickupLocationCode = pickupLocationCode;
    }

    public String getDeliveryLocation() {
        return deliveryLocation;
    }

    public void setDeliveryLocation(String deliveryLocation) {
        this.deliveryLocation = deliveryLocation;
    }

    public String getDeliveryLocationCode() {
        return deliveryLocationCode;
    }

    public void setDeliveryLocationCode(String deliveryLocationCode) {
        this.deliveryLocationCode = deliveryLocationCode;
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
