package com.umdelivery.api.repository;

import com.umdelivery.api.entity.RouteCacheEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import java.time.OffsetDateTime;
import java.util.Optional;

@Repository
public interface RouteCacheRepository extends JpaRepository<RouteCacheEntity, String> {

    /**
     * Find cached route if not expired.
     */
    @Query("SELECT r FROM RouteCacheEntity r WHERE r.cacheKey = :key AND r.expiresAt > :now")
    Optional<RouteCacheEntity> findValidCache(@Param("key") String cacheKey, @Param("now") OffsetDateTime now);

    /**
     * Lazy cleanup: delete expired entries.
     * Called periodically during cache inserts to prevent table bloat.
     */
    @Modifying
    @Transactional
    @Query("DELETE FROM RouteCacheEntity r WHERE r.expiresAt < :now")
    int deleteExpiredEntries(@Param("now") OffsetDateTime now);

    /**
     * Count total cached routes.
     */
    @Query("SELECT COUNT(r) FROM RouteCacheEntity r")
    long countAll();
}
