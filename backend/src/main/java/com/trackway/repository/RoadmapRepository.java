package com.trackway.repository;

import com.trackway.entity.Roadmap;
import com.trackway.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface RoadmapRepository extends JpaRepository<Roadmap, Long> {
    List<Roadmap> findByOwner(User owner);
}
