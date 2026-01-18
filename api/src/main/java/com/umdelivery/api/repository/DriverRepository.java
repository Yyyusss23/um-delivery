package com.umdelivery.api.repository;

import com.umdelivery.api.entity.DriverEntity;
import org.springframework.data.repository.CrudRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface DriverRepository extends CrudRepository<DriverEntity, UUID> {
    Optional<DriverEntity> findByDriverCode(String driverCode);

    Optional<DriverEntity> findByEmail(String email);

    Optional<DriverEntity> findByUser(com.umdelivery.api.entity.UserEntity user);

    Optional<DriverEntity> findByUser_Id(java.util.UUID userId);

    boolean existsByDriverCode(String driverCode);

    List<DriverEntity> findByStatus(String status);

    @Query("SELECT d FROM DriverEntity d LEFT JOIN FETCH d.currentLocation")
    List<DriverEntity> findAllWithLocation();

    long countByStatus(String status);

    long countByAccountStatus(String accountStatus);

    // Analytics: Driver Performance (Active drivers only)
    @Query(value = "SELECT d.name, d.status, COUNT(o.id) as deliveries, COALESCE(AVG(r.rating), 4.2) as rating FROM drivers d LEFT JOIN orders o ON o.driver_id = d.id AND o.status = 'delivered' LEFT JOIN ratings r ON r.driver_id = d.id WHERE d.account_status = 'active' GROUP BY d.id, d.name, d.status ORDER BY COUNT(o.id) DESC", nativeQuery = true)
    List<Object[]> getDriverPerformanceStats();
}
