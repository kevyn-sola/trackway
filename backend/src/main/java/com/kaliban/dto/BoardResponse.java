package com.kaliban.dto;

import com.kaliban.entity.Board;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@Data
@Builder
@AllArgsConstructor
public class BoardResponse {
    private Long id;
    private String name;
    private String description;
    private String logo;
    private String category;
    private UserResponse owner;
    private Set<UserResponse> members;
    private List<ColumnResponse> columns;
    private LocalDateTime createdAt;

    public static BoardResponse from(Board board) {
        return BoardResponse.builder()
                .id(board.getId())
                .name(board.getName())
                .description(board.getDescription())
                .logo(board.getLogo())
                .category(board.getCategory())
                .owner(UserResponse.from(board.getOwner()))
                .members(board.getMembers().stream().map(UserResponse::from).collect(Collectors.toSet()))
                .columns(board.getColumns().stream().map(ColumnResponse::from).toList())
                .createdAt(board.getCreatedAt())
                .build();
    }

    public static BoardResponse summary(Board board) {
        return BoardResponse.builder()
                .id(board.getId())
                .name(board.getName())
                .description(board.getDescription())
                .logo(board.getLogo())
                .category(board.getCategory())
                .owner(UserResponse.from(board.getOwner()))
                .members(board.getMembers().stream().map(UserResponse::from).collect(Collectors.toSet()))
                .createdAt(board.getCreatedAt())
                .build();
    }
}
