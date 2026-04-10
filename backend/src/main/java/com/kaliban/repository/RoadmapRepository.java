package com.kaliban.repository;

import com.kaliban.entity.Roadmap;
import com.kaliban.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface RoadmapRepository extends JpaRepository<Roadmap, Long> {
    List<Roadmap> findByOwner(User owner);
}
