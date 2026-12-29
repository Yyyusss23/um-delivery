package com.umdelivery.api.repository;

import com.umdelivery.api.entity.OrderEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface OrderRepository extends JpaRepository<OrderEntity, UUID> {
        Optional<OrderEntity> findByOrderCode(String orderCode);

        boolean existsByOrderCode(String orderCode);

        List<OrderEntity> findByStatus(String status);

        List<OrderEntity> findByStatusOrderByPriorityAscOrderTimeAsc(String status);

        @Query("SELECT o FROM OrderEntity o LEFT JOIN FETCH o.pickupLocation LEFT JOIN FETCH o.deliveryLocation LEFT JOIN FETCH o.assignedDriver")
        List<OrderEntity> findAllWithRelationsAdminOnly();

        @Query("SELECT o FROM OrderEntity o LEFT JOIN FETCH o.pickupLocation LEFT JOIN FETCH o.deliveryLocation WHERE o.status = 'pending' AND o.assignedDriver IS NULL")
        List<OrderEntity> findAvailableOrdersWithRelations();

        @Query("SELECT o FROM OrderEntity o LEFT JOIN FETCH o.pickupLocation LEFT JOIN FETCH o.deliveryLocation LEFT JOIN FETCH o.assignedDriver WHERE o.status = :status")
        List<OrderEntity> findByStatusWithRelationsAdminOnly(@Param("status") String status);

        @Query("SELECT o FROM OrderEntity o LEFT JOIN FETCH o.pickupLocation LEFT JOIN FETCH o.deliveryLocation LEFT JOIN FETCH o.assignedDriver WHERE LOWER(o.studentName) LIKE LOWER(CONCAT('%', :query, '%')) OR LOWER(o.orderCode) LIKE LOWER(CONCAT('%', :query, '%'))")
        List<OrderEntity> searchByQueryAdminOnly(@Param("query") String query);

        @Query("SELECT o FROM OrderEntity o LEFT JOIN FETCH o.pickupLocation LEFT JOIN FETCH o.deliveryLocation LEFT JOIN FETCH o.assignedDriver d WHERE d.driverCode = :driverCode")
        List<OrderEntity> findByDriverCodeWithRelationsAdminOnly(@Param("driverCode") String driverCode);

        @Query("SELECT o FROM OrderEntity o LEFT JOIN FETCH o.pickupLocation LEFT JOIN FETCH o.deliveryLocation LEFT JOIN FETCH o.assignedDriver d WHERE d.id = :driverId")
        List<OrderEntity> findByAssignedDriverIdWithRelations(@Param("driverId") UUID driverId);

        @Query("SELECT o FROM OrderEntity o LEFT JOIN FETCH o.pickupLocation LEFT JOIN FETCH o.deliveryLocation LEFT JOIN FETCH o.assignedDriver WHERE o.sender.id = :userId OR (o.assignedDriver IS NOT NULL AND o.assignedDriver.user.id = :userId)")
        List<OrderEntity> findBySenderIdOrAssignedToUserWithRelations(@Param("userId") UUID userId);

        long countByStatus(String status);

        long countByPriorityAndStatus(Integer priority, String status);

        long countByAssignedDriverAndStatus(com.umdelivery.api.entity.DriverEntity assignedDriver, String status);

        List<OrderEntity> findByAssignedDriver(com.umdelivery.api.entity.DriverEntity assignedDriver);

        // Analytics: Revenue by Day (Postgres-compatible)
        @Query(value = "SELECT TO_CHAR(created_at, 'Dy') as day, SUM(offer_price) as revenue FROM orders WHERE status = 'delivered' AND created_at >= NOW() - INTERVAL '7 days' GROUP BY TO_CHAR(created_at, 'Dy'), EXTRACT(DOW FROM created_at) ORDER BY EXTRACT(DOW FROM created_at)", nativeQuery = true)
        List<Object[]> getWeeklyRevenueStats();

        // Analytics: Activity by Hour
        @Query(value = "SELECT EXTRACT(HOUR FROM created_at) as hour, COUNT(*) as cnt FROM orders WHERE created_at >= NOW() - INTERVAL '24 hours' GROUP BY EXTRACT(HOUR FROM created_at) ORDER BY hour", nativeQuery = true)
        List<Object[]> getHourlyActivityStats();

        // ==========================================
        // PAGINATION SUPPORT
        // ==========================================

        /**
         * Count total orders with optional status filter (for Admin).
         */
        @Query("SELECT COUNT(o) FROM OrderEntity o WHERE (:status IS NULL OR o.status = :status)")
        long countByStatusFilter(@Param("status") String status);

        /**
         * Paginated query for all orders (Admin use).
         * Uses native SQL for LIMIT/OFFSET since we avoid Spring Data Pageable.
         */
        /**
         * Paginated query for all orders (Admin use).
         * Uses JPQL with JOIN FETCH to eagerly load associations.
         */
        @Query("SELECT o FROM OrderEntity o " +
                        "LEFT JOIN FETCH o.pickupLocation " +
                        "LEFT JOIN FETCH o.deliveryLocation " +
                        "LEFT JOIN FETCH o.assignedDriver " +
                        "WHERE (:status IS NULL OR o.status = :status) " +
                        "ORDER BY o.priority ASC, o.createdAt DESC")
        List<OrderEntity> findAllPaginated(@Param("status") String status,
                        org.springframework.data.domain.Pageable pageable);

        /**
         * Count orders for a specific user (sender or assigned driver).
         */
        @Query("SELECT COUNT(o) FROM OrderEntity o " +
                        "LEFT JOIN o.assignedDriver d " +
                        "WHERE " +
                        "(o.sender.id = :userId OR (d IS NOT NULL AND d.user.id = :userId)) " +
                        "AND (:status IS NULL OR o.status = :status)")
        long countByUserAndStatus(@Param("userId") UUID userId, @Param("status") String status);

        /**
         * Paginated query for user's own orders.
         */
        @Query("SELECT o FROM OrderEntity o " +
                        "LEFT JOIN FETCH o.pickupLocation " +
                        "LEFT JOIN FETCH o.deliveryLocation " +
                        "LEFT JOIN FETCH o.assignedDriver d " +
                        "LEFT JOIN o.sender s " + // Join sender for filtering
                        "WHERE (s.id = :userId OR (d.user.id = :userId)) " +
                        "AND (:status IS NULL OR o.status = :status) " +
                        "ORDER BY o.createdAt DESC")
        List<OrderEntity> findByUserPaginated(@Param("userId") UUID userId,
                        @Param("status") String status,
                        org.springframework.data.domain.Pageable pageable);

        /**
         * Count active orders for a driver.
         * Active = assigned, picked_up, or delivering.
         */
        @Query("SELECT COUNT(o) FROM OrderEntity o WHERE o.assignedDriver.id = :driverId AND o.status IN ('assigned', 'picked_up', 'delivering')")
        int countActiveByDriverId(@Param("driverId") UUID driverId);

        /**
         * Find active orders for a driver (for route planning).
         * Returns orders with relations eagerly loaded.
         */
        @Query("SELECT o FROM OrderEntity o LEFT JOIN FETCH o.pickupLocation LEFT JOIN FETCH o.deliveryLocation WHERE o.assignedDriver = :driver AND o.status IN ('assigned', 'picked_up', 'delivering') ORDER BY o.orderTime ASC")
        List<OrderEntity> findActiveByDriver(@Param("driver") com.umdelivery.api.entity.DriverEntity driver);

        /**
         * Orders created since a moment in time, with the pickup location loaded
         * (used by UC5.5 "Forecast demand by location and hour").
         */
        @Query("SELECT o FROM OrderEntity o JOIN FETCH o.pickupLocation WHERE o.createdAt >= :since")
        List<OrderEntity> findCreatedSinceWithPickup(@Param("since") java.time.OffsetDateTime since);
}
