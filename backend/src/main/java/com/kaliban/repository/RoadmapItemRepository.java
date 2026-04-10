package com.kaliban.repository;

import com.kaliban.entity.RoadmapItem;
import org.springframework.data.jpa.repository.JpaRepository;

public interface RoadmapItemRepository extends JpaRepository<RoadmapItem, Long> {
}
