package com.trackway.repository;

import com.trackway.entity.RoadmapItem;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface RoadmapItemRepository extends JpaRepository<RoadmapItem, Long> {

    @Query("SELECT ri FROM RoadmapItem ri JOIN ri.linkedTasks t WHERE t.id = :taskId AND ri.roadmap.id = :roadmapId")
    List<RoadmapItem> findByLinkedTaskAndRoadmap(@Param("taskId") Long taskId, @Param("roadmapId") Long roadmapId);
}
