package com.umdelivery.api.repository;

import com.umdelivery.api.entity.RouteEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.UUID;
import java.util.Optional;

@Repository
public interface RouteRepository extends JpaRepository<RouteEntity, UUID> {

    @Query("SELECT r FROM RouteEntity r JOIN FETCH r.fromLocation JOIN FETCH r.toLocation")
    List<RouteEntity> findAllWithLocations();

    Optional<RouteEntity> findByFromLocationIdAndToLocationId(UUID fromId, UUID toId);
}
