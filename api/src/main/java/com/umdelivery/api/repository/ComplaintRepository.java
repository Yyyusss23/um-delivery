package com.umdelivery.api.repository;

import com.umdelivery.api.entity.ComplaintEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;
import java.util.UUID;

@Repository
public interface ComplaintRepository extends JpaRepository<ComplaintEntity, UUID> {

    @Query("SELECT c FROM ComplaintEntity c JOIN FETCH c.order JOIN FETCH c.filedBy ORDER BY c.createdAt DESC")
    List<ComplaintEntity> findAllWithRelations();

    @Query("SELECT c FROM ComplaintEntity c JOIN FETCH c.order JOIN FETCH c.filedBy " +
            "WHERE c.status = :status ORDER BY c.createdAt DESC")
    List<ComplaintEntity> findByStatusWithRelations(@Param("status") String status);

    @Query("SELECT c FROM ComplaintEntity c JOIN FETCH c.order JOIN FETCH c.filedBy " +
            "WHERE c.filedBy.id = :userId ORDER BY c.createdAt DESC")
    List<ComplaintEntity> findByFiledByWithRelations(@Param("userId") UUID userId);

    @Query("SELECT c FROM ComplaintEntity c JOIN FETCH c.order JOIN FETCH c.filedBy " +
            "WHERE c.filedBy.id = :userId AND c.status = :status ORDER BY c.createdAt DESC")
    List<ComplaintEntity> findByFiledByAndStatusWithRelations(@Param("userId") UUID userId,
            @Param("status") String status);

    @Query("SELECT COUNT(c) > 0 FROM ComplaintEntity c " +
            "WHERE c.order.id = :orderId AND c.filedBy.id = :userId AND c.status IN :statuses")
    boolean existsActiveByOrderAndUser(@Param("orderId") UUID orderId, @Param("userId") UUID userId,
            @Param("statuses") Collection<String> statuses);
}
