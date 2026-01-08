package com.umdelivery.api.repository;

import com.umdelivery.api.entity.RiderEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface RiderRepository extends JpaRepository<RiderEntity, UUID> {
    Optional<RiderEntity> findByRiderCode(String riderCode);

    boolean existsByRiderCode(String riderCode);

    List<RiderEntity> findByStatus(String status);

    @Query("SELECT r FROM RiderEntity r LEFT JOIN FETCH r.currentLocation")
    List<RiderEntity> findAllWithLocation();

    long countByStatus(String status);
}
