package com.umdelivery.api.repository;

import com.umdelivery.api.entity.BidEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface BidRepository extends JpaRepository<BidEntity, UUID> {
    List<BidEntity> findByOrderId(UUID orderId);

    List<BidEntity> findByDriverId(UUID driverId);
}
