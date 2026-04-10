package com.kaliban.controller;

import com.kaliban.dto.ActivityLogResponse;
import com.kaliban.entity.ActivityType;
import com.kaliban.entity.User;
import com.kaliban.service.ActivityService;
import com.kaliban.service.BoardService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/boards/{boardId}/activity")
@RequiredArgsConstructor
public class ActivityController {

    private final ActivityService activityService;
    private final BoardService boardService;

    @GetMapping
    public ResponseEntity<List<ActivityLogResponse>> getActivity(
            @PathVariable Long boardId,
            @RequestParam(required = false) ActivityType type,
            @RequestParam(required = false) Long userId,
            @RequestParam(defaultValue = "50") int limit,
            @AuthenticationPrincipal User user
    ) {
        boardService.findBoardWithAccess(boardId, user);
        return ResponseEntity.ok(activityService.getActivity(boardId, type, userId, limit));
    }
}
