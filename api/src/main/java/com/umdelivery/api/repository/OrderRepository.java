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

    @Query("SELECT o FROM OrderEntity o LEFT JOIN FETCH o.pickupLocation LEFT JOIN FETCH o.deliveryLocation LEFT JOIN FETCH o.assignedRider")
    List<OrderEntity> findAllWithRelations();

    @Query("SELECT o FROM OrderEntity o LEFT JOIN FETCH o.pickupLocation LEFT JOIN FETCH o.deliveryLocation LEFT JOIN FETCH o.assignedRider WHERE o.status = :status")
    List<OrderEntity> findByStatusWithRelations(@Param("status") String status);

    @Query("SELECT o FROM OrderEntity o LEFT JOIN FETCH o.pickupLocation LEFT JOIN FETCH o.deliveryLocation LEFT JOIN FETCH o.assignedRider WHERE LOWER(o.studentName) LIKE LOWER(CONCAT('%', :query, '%')) OR LOWER(o.orderCode) LIKE LOWER(CONCAT('%', :query, '%'))")
    List<OrderEntity> searchByQuery(@Param("query") String query);

    @Query("SELECT o FROM OrderEntity o LEFT JOIN FETCH o.pickupLocation LEFT JOIN FETCH o.deliveryLocation LEFT JOIN FETCH o.assignedRider r WHERE r.riderCode = :riderCode")
    List<OrderEntity> findByRiderCodeWithRelations(@Param("riderCode") String riderCode);

    long countByStatus(String status);

    long countByPriorityAndStatus(Integer priority, String status);
}
