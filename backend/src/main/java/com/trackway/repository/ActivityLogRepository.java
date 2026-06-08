package com.trackway.repository;

import com.trackway.entity.ActivityLog;
import com.trackway.entity.ActivityType;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface ActivityLogRepository extends JpaRepository<ActivityLog, Long> {

    List<ActivityLog> findByBoardIdOrderByCreatedAtDesc(Long boardId, Pageable pageable);

    @Query("SELECT a FROM ActivityLog a WHERE a.board.id = :boardId " +
           "AND (:type IS NULL OR a.type = :type) " +
           "AND (:userId IS NULL OR a.user.id = :userId) " +
           "ORDER BY a.createdAt DESC")
    List<ActivityLog> findFiltered(
            @Param("boardId") Long boardId,
            @Param("type") ActivityType type,
            @Param("userId") Long userId,
            Pageable pageable
    );
}
