package com.trackway.repository;

import com.trackway.entity.Board;
import com.trackway.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface BoardRepository extends JpaRepository<Board, Long> {

    @Query("SELECT b FROM Board b WHERE b.owner = :user OR :user MEMBER OF b.members")
    List<Board> findAllByUser(@Param("user") User user);
}
