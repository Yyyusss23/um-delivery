package com.umdelivery.api.repository;

import com.umdelivery.api.entity.DriverEntity;
import org.springframework.data.repository.CrudRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface DriverRepository extends CrudRepository<DriverEntity, UUID> {
    Optional<DriverEntity> findByDriverCode(String driverCode);

    @Query("SELECT d FROM DriverEntity d JOIN FETCH d.user WHERE d.user.email = :email")
    Optional<DriverEntity> findByEmail(@Param("email") String email);

    Optional<DriverEntity> findByUser_Id(UUID userId);

    // Fallback for email lookup via User relation
    Optional<DriverEntity> findByUser_Email(String email);

    boolean existsByDriverCode(String driverCode);

    List<DriverEntity> findByStatus(String status);

    @Query("SELECT d FROM DriverEntity d LEFT JOIN FETCH d.currentLocation")
    List<DriverEntity> findAllWithLocation();

    long countByStatus(String status);

    long countByAccountStatus(String accountStatus);

    // Analytics: Driver Performance (Active drivers only)
    @Query(value = "SELECT u.full_name, d.status, COUNT(o.id) as deliveries, COALESCE(AVG(r.rating), 4.2) as rating FROM drivers d JOIN users u ON d.user_id = u.id LEFT JOIN orders o ON o.driver_id = d.id AND o.status = 'delivered' LEFT JOIN ratings r ON r.driver_id = d.id WHERE d.account_status = 'active' GROUP BY d.id, u.full_name, d.status ORDER BY COUNT(o.id) DESC", nativeQuery = true)
    List<Object[]> getDriverPerformanceStats();

    // Lookup by rider ID (R-XXXXX format)
    Optional<DriverEntity> findByRiderId(String riderId);
}
