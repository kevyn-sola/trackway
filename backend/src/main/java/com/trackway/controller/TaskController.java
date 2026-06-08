package com.trackway.controller;

import com.trackway.dto.TaskMoveRequest;
import com.trackway.dto.TaskRequest;
import com.trackway.dto.TaskResponse;
import com.trackway.entity.User;
import com.trackway.service.TaskService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/boards/{boardId}/tasks")
@RequiredArgsConstructor
public class TaskController {

    private final TaskService taskService;

    @PostMapping
    public ResponseEntity<TaskResponse> createTask(
            @PathVariable Long boardId,
            @Valid @RequestBody TaskRequest request,
            @AuthenticationPrincipal User user
    ) {
        return ResponseEntity.status(HttpStatus.CREATED).body(taskService.createTask(boardId, request, user));
    }

    @GetMapping("/{taskId}")
    public ResponseEntity<TaskResponse> getTask(
            @PathVariable Long boardId,
            @PathVariable Long taskId,
            @AuthenticationPrincipal User user
    ) {
        return ResponseEntity.ok(taskService.getTask(taskId, user));
    }

    @PutMapping("/{taskId}")
    public ResponseEntity<TaskResponse> updateTask(
            @PathVariable Long boardId,
            @PathVariable Long taskId,
            @Valid @RequestBody TaskRequest request,
            @AuthenticationPrincipal User user
    ) {
        return ResponseEntity.ok(taskService.updateTask(taskId, request, user));
    }

    @PutMapping("/{taskId}/move")
    public ResponseEntity<TaskResponse> moveTask(
            @PathVariable Long boardId,
            @PathVariable Long taskId,
            @Valid @RequestBody TaskMoveRequest request,
            @AuthenticationPrincipal User user
    ) {
        return ResponseEntity.ok(taskService.moveTask(taskId, request, user));
    }

    @DeleteMapping("/{taskId}")
    public ResponseEntity<Void> deleteTask(
            @PathVariable Long boardId,
            @PathVariable Long taskId,
            @AuthenticationPrincipal User user
    ) {
        taskService.deleteTask(taskId, user);
        return ResponseEntity.noContent().build();
    }
}
