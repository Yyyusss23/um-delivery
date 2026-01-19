package com.umdelivery.api.repository;

import com.umdelivery.api.entity.LocationEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface LocationRepository extends JpaRepository<LocationEntity, UUID> {

    Optional<LocationEntity> findByCode(String code);

    boolean existsByCode(String code);

    Optional<LocationEntity> findByOsmId(Long osmId);

    List<LocationEntity> findByType(String type);

    Optional<LocationEntity> findByName(String name);

    @Query("SELECT l FROM LocationEntity l WHERE LOWER(l.name) LIKE LOWER(CONCAT('%', :query, '%'))")
    List<LocationEntity> searchByName(@Param("query") String query);

    @Query("SELECT l FROM LocationEntity l WHERE l.type = :type ORDER BY l.name")
    List<LocationEntity> findByTypeOrdered(@Param("type") String type);
}
