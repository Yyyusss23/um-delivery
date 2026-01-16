package com.umdelivery.api.repository;

import com.umdelivery.api.entity.RatingEntity;
import com.umdelivery.api.entity.OrderEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface RatingRepository extends JpaRepository<RatingEntity, UUID> {

    /**
     * Find all ratings for a specific order.
     */
    List<RatingEntity> findByOrderId(UUID orderId);

    /**
     * Find a rating by order and rater type (to check if already rated).
     */
    Optional<RatingEntity> findByOrderAndRaterType(OrderEntity order, String raterType);

    /**
     * Check if a rating exists for this order and rater type.
     */
    boolean existsByOrderAndRaterType(OrderEntity order, String raterType);

    /**
     * Get average rating for a specific driver (ratings given BY senders TO
     * drivers).
     * Returns null if no ratings exist.
     */
    @Query("SELECT AVG(r.rating) FROM RatingEntity r " +
            "WHERE r.order.assignedDriver.id = :driverId AND r.raterType = 'sender'")
    Double getAverageRatingForDriver(@Param("driverId") UUID driverId);

    /**
     * Count ratings for a driver.
     */
    @Query("SELECT COUNT(r) FROM RatingEntity r " +
            "WHERE r.order.assignedDriver.id = :driverId AND r.raterType = 'sender'")
    Long countRatingsForDriver(@Param("driverId") UUID driverId);
}
