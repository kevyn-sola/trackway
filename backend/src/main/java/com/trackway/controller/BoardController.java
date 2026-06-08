package com.trackway.controller;

import com.trackway.dto.*;
import com.trackway.entity.User;
import com.trackway.service.BoardService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/boards")
@RequiredArgsConstructor
public class BoardController {

    private final BoardService boardService;

    @GetMapping
    public ResponseEntity<List<BoardResponse>> getBoards(@AuthenticationPrincipal User user) {
        return ResponseEntity.ok(boardService.getBoardsForUser(user));
    }

    @PostMapping
    public ResponseEntity<BoardResponse> createBoard(
            @Valid @RequestBody BoardRequest request,
            @AuthenticationPrincipal User user
    ) {
        return ResponseEntity.status(HttpStatus.CREATED).body(boardService.createBoard(request, user));
    }

    @GetMapping("/{id}")
    public ResponseEntity<BoardResponse> getBoard(
            @PathVariable Long id,
            @AuthenticationPrincipal User user
    ) {
        return ResponseEntity.ok(boardService.getBoard(id, user));
    }

    @PutMapping("/{id}")
    public ResponseEntity<BoardResponse> updateBoard(
            @PathVariable Long id,
            @Valid @RequestBody BoardRequest request,
            @AuthenticationPrincipal User user
    ) {
        return ResponseEntity.ok(boardService.updateBoard(id, request, user));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteBoard(
            @PathVariable Long id,
            @AuthenticationPrincipal User user
    ) {
        boardService.deleteBoard(id, user);
        return ResponseEntity.noContent().build();
    }

    // --- Colonnes ---

    @PostMapping("/{boardId}/columns")
    public ResponseEntity<ColumnResponse> addColumn(
            @PathVariable Long boardId,
            @Valid @RequestBody ColumnRequest request,
            @AuthenticationPrincipal User user
    ) {
        return ResponseEntity.status(HttpStatus.CREATED).body(boardService.addColumn(boardId, request, user));
    }

    @PutMapping("/columns/{columnId}")
    public ResponseEntity<ColumnResponse> updateColumn(
            @PathVariable Long columnId,
            @Valid @RequestBody ColumnRequest request,
            @AuthenticationPrincipal User user
    ) {
        return ResponseEntity.ok(boardService.updateColumn(columnId, request, user));
    }

    @DeleteMapping("/columns/{columnId}")
    public ResponseEntity<Void> deleteColumn(
            @PathVariable Long columnId,
            @AuthenticationPrincipal User user
    ) {
        boardService.deleteColumn(columnId, user);
        return ResponseEntity.noContent().build();
    }

    @PutMapping("/{boardId}/columns/reorder")
    public ResponseEntity<List<ColumnResponse>> reorderColumns(
            @PathVariable Long boardId,
            @Valid @RequestBody ColumnReorderRequest request,
            @AuthenticationPrincipal User user
    ) {
        return ResponseEntity.ok(boardService.reorderColumns(boardId, request, user));
    }

    // --- Labels ---

    @GetMapping("/{boardId}/labels")
    public ResponseEntity<List<LabelResponse>> getLabels(
            @PathVariable Long boardId,
            @AuthenticationPrincipal User user
    ) {
        return ResponseEntity.ok(boardService.getLabels(boardId, user));
    }

    @PostMapping("/{boardId}/labels")
    public ResponseEntity<LabelResponse> createLabel(
            @PathVariable Long boardId,
            @Valid @RequestBody LabelRequest request,
            @AuthenticationPrincipal User user
    ) {
        return ResponseEntity.status(HttpStatus.CREATED).body(boardService.createLabel(boardId, request, user));
    }

    @DeleteMapping("/labels/{labelId}")
    public ResponseEntity<Void> deleteLabel(@PathVariable Long labelId) {
        boardService.deleteLabel(labelId);
        return ResponseEntity.noContent().build();
    }
}
