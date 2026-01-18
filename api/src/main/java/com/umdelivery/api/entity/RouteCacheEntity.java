package com.umdelivery.api.entity;

import jakarta.persistence.*;
import java.time.OffsetDateTime;

/**
 * Cache for ORS routing responses.
 * Persisted in DB to survive Render cold starts.
 */
@Entity
@Table(name = "routes_cache", indexes = {
        @Index(name = "idx_routes_cache_expires", columnList = "expiresAt")
})
public class RouteCacheEntity {

    @Id
    @Column(name = "cache_key", length = 128)
    private String cacheKey; // format: profile|startLat4|startLng4|endLat4|endLng4

    @Column(nullable = false, length = 32)
    private String profile; // driving-car, cycling-regular, foot-walking

    @Column(nullable = false)
    private Double startLat;

    @Column(nullable = false)
    private Double startLng;

    @Column(nullable = false)
    private Double endLat;

    @Column(nullable = false)
    private Double endLng;

    @Column(columnDefinition = "TEXT", nullable = false)
    private String geojson; // Full GeoJSON LineString or FeatureCollection

    @Column
    private Double distanceMeters;

    @Column
    private Double durationSeconds;

    @Column(name = "is_fallback")
    private Boolean isFallback = false; // True if this is a straight-line fallback

    @Column(name = "created_at", nullable = false)
    private OffsetDateTime createdAt;

    @Column(name = "expires_at", nullable = false)
    private OffsetDateTime expiresAt;

    @PrePersist
    protected void onCreate() {
        createdAt = OffsetDateTime.now();
    }

    // Getters and Setters
    public String getCacheKey() {
        return cacheKey;
    }

    public void setCacheKey(String cacheKey) {
        this.cacheKey = cacheKey;
    }

    public String getProfile() {
        return profile;
    }

    public void setProfile(String profile) {
        this.profile = profile;
    }

    public Double getStartLat() {
        return startLat;
    }

    public void setStartLat(Double startLat) {
        this.startLat = startLat;
    }

    public Double getStartLng() {
        return startLng;
    }

    public void setStartLng(Double startLng) {
        this.startLng = startLng;
    }

    public Double getEndLat() {
        return endLat;
    }

    public void setEndLat(Double endLat) {
        this.endLat = endLat;
    }

    public Double getEndLng() {
        return endLng;
    }

    public void setEndLng(Double endLng) {
        this.endLng = endLng;
    }

    public String getGeojson() {
        return geojson;
    }

    public void setGeojson(String geojson) {
        this.geojson = geojson;
    }

    public Double getDistanceMeters() {
        return distanceMeters;
    }

    public void setDistanceMeters(Double distanceMeters) {
        this.distanceMeters = distanceMeters;
    }

    public Double getDurationSeconds() {
        return durationSeconds;
    }

    public void setDurationSeconds(Double durationSeconds) {
        this.durationSeconds = durationSeconds;
    }

    public Boolean getIsFallback() {
        return isFallback;
    }

    public void setIsFallback(Boolean isFallback) {
        this.isFallback = isFallback;
    }

    public OffsetDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(OffsetDateTime createdAt) {
        this.createdAt = createdAt;
    }

    public OffsetDateTime getExpiresAt() {
        return expiresAt;
    }

    public void setExpiresAt(OffsetDateTime expiresAt) {
        this.expiresAt = expiresAt;
    }

    /**
     * Generate cache key from routing parameters.
     * Uses 4 decimal precision (~11m) for high cache hit rate.
     */
    public static String generateCacheKey(String profile, double startLat, double startLng, double endLat,
            double endLng) {
        return String.format("%s|%.4f|%.4f|%.4f|%.4f", profile, startLat, startLng, endLat, endLng);
    }
}
