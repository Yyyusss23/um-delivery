package com.umdelivery.api.repository;

import com.umdelivery.api.entity.DispatchEventEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.UUID;

@Repository
public interface DispatchEventRepository extends JpaRepository<DispatchEventEntity, UUID> {
    List<DispatchEventEntity> findByOrderIdOrderByCreatedAtDesc(UUID orderId);
}
