package com.trackway.repository;

import com.trackway.entity.SharedLink;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface SharedLinkRepository extends JpaRepository<SharedLink, Long> {

    Optional<SharedLink> findByToken(String token);

    List<SharedLink> findByRoadmapIdOrderByCreatedAtDesc(Long roadmapId);
}
