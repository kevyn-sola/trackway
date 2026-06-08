package com.trackway.controller;

import com.trackway.dto.*;
import com.trackway.entity.User;
import com.trackway.service.RoadmapService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/roadmaps")
@RequiredArgsConstructor
public class RoadmapController {

    private final RoadmapService roadmapService;

    @GetMapping
    public ResponseEntity<List<RoadmapResponse>> getRoadmaps(@AuthenticationPrincipal User user) {
        return ResponseEntity.ok(roadmapService.getRoadmaps(user));
    }

    @PostMapping
    public ResponseEntity<RoadmapResponse> createRoadmap(
            @Valid @RequestBody RoadmapRequest request,
            @AuthenticationPrincipal User user
    ) {
        return ResponseEntity.status(HttpStatus.CREATED).body(roadmapService.createRoadmap(request, user));
    }

    @GetMapping("/{id}")
    public ResponseEntity<RoadmapResponse> getRoadmap(
            @PathVariable Long id,
            @AuthenticationPrincipal User user
    ) {
        return ResponseEntity.ok(roadmapService.getRoadmap(id, user));
    }

    @PutMapping("/{id}")
    public ResponseEntity<RoadmapResponse> updateRoadmap(
            @PathVariable Long id,
            @Valid @RequestBody RoadmapRequest request,
            @AuthenticationPrincipal User user
    ) {
        return ResponseEntity.ok(roadmapService.updateRoadmap(id, request, user));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteRoadmap(
            @PathVariable Long id,
            @AuthenticationPrincipal User user
    ) {
        roadmapService.deleteRoadmap(id, user);
        return ResponseEntity.noContent().build();
    }

    // --- Items ---

    @PostMapping("/{roadmapId}/items")
    public ResponseEntity<RoadmapItemResponse> addItem(
            @PathVariable Long roadmapId,
            @Valid @RequestBody RoadmapItemRequest request,
            @AuthenticationPrincipal User user
    ) {
        return ResponseEntity.status(HttpStatus.CREATED).body(roadmapService.addItem(roadmapId, request, user));
    }

    @PutMapping("/items/{itemId}")
    public ResponseEntity<RoadmapItemResponse> updateItem(
            @PathVariable Long itemId,
            @Valid @RequestBody RoadmapItemRequest request,
            @AuthenticationPrincipal User user
    ) {
        return ResponseEntity.ok(roadmapService.updateItem(itemId, request, user));
    }

    @DeleteMapping("/items/{itemId}")
    public ResponseEntity<Void> deleteItem(
            @PathVariable Long itemId,
            @AuthenticationPrincipal User user
    ) {
        roadmapService.deleteItem(itemId, user);
        return ResponseEntity.noContent().build();
    }

    @PutMapping("/{roadmapId}/items/reorder")
    public ResponseEntity<List<RoadmapItemResponse>> reorderItems(
            @PathVariable Long roadmapId,
            @RequestBody List<Long> itemIds,
            @AuthenticationPrincipal User user
    ) {
        return ResponseEntity.ok(roadmapService.reorderItems(roadmapId, itemIds, user));
    }

    // --- Liaison taches ---

    @PutMapping("/items/{itemId}/tasks")
    public ResponseEntity<RoadmapItemResponse> linkTasks(
            @PathVariable Long itemId,
            @Valid @RequestBody LinkTasksRequest request,
            @AuthenticationPrincipal User user
    ) {
        return ResponseEntity.ok(roadmapService.linkTasks(itemId, request, user));
    }

    @DeleteMapping("/items/{itemId}/tasks/{taskId}")
    public ResponseEntity<RoadmapItemResponse> unlinkTask(
            @PathVariable Long itemId,
            @PathVariable Long taskId,
            @AuthenticationPrincipal User user
    ) {
        return ResponseEntity.ok(roadmapService.unlinkTask(itemId, taskId, user));
    }
}
