package com.trackway.controller;

import com.trackway.dto.ActivityLogResponse;
import com.trackway.entity.ActivityType;
import com.trackway.entity.User;
import com.trackway.service.ActivityService;
import com.trackway.service.BoardService;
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
