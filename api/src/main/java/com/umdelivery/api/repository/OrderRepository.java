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
    List<OrderEntity> findAllWithRelations();

    @Query("SELECT o FROM OrderEntity o LEFT JOIN FETCH o.pickupLocation LEFT JOIN FETCH o.deliveryLocation LEFT JOIN FETCH o.assignedDriver WHERE o.status = :status")
    List<OrderEntity> findByStatusWithRelations(@Param("status") String status);

    @Query("SELECT o FROM OrderEntity o LEFT JOIN FETCH o.pickupLocation LEFT JOIN FETCH o.deliveryLocation LEFT JOIN FETCH o.assignedDriver WHERE LOWER(o.studentName) LIKE LOWER(CONCAT('%', :query, '%')) OR LOWER(o.orderCode) LIKE LOWER(CONCAT('%', :query, '%'))")
    List<OrderEntity> searchByQuery(@Param("query") String query);

    @Query("SELECT o FROM OrderEntity o LEFT JOIN FETCH o.pickupLocation LEFT JOIN FETCH o.deliveryLocation LEFT JOIN FETCH o.assignedDriver d WHERE d.driverCode = :driverCode")
    List<OrderEntity> findByDriverCodeWithRelations(@Param("driverCode") String driverCode);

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
}
