package com.trackway.dto;

import com.trackway.entity.Roadmap;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;
import java.util.List;

@Data
@Builder
@AllArgsConstructor
public class RoadmapResponse {
    private Long id;
    private String clientName;
    private String clientLogo;
    private String description;
    private String category;
    private UserResponse owner;
    private List<RoadmapItemResponse> items;
    private Long linkedBoardId;
    private String linkedBoardName;
    private Integer itemCount;
    private LocalDateTime createdAt;

    public static RoadmapResponse from(Roadmap roadmap) {
        return RoadmapResponse.builder()
                .id(roadmap.getId())
                .clientName(roadmap.getClientName())
                .clientLogo(roadmap.getClientLogo())
                .description(roadmap.getDescription())
                .category(roadmap.getCategory())
                .owner(UserResponse.from(roadmap.getOwner()))
                .items(roadmap.getItems().stream().map(RoadmapItemResponse::from).toList())
                .linkedBoardId(roadmap.getLinkedBoard() != null ? roadmap.getLinkedBoard().getId() : null)
                .linkedBoardName(roadmap.getLinkedBoard() != null ? roadmap.getLinkedBoard().getName() : null)
                .itemCount(roadmap.getItems().size())
                .createdAt(roadmap.getCreatedAt())
                .build();
    }

    public static RoadmapResponse summary(Roadmap roadmap) {
        return RoadmapResponse.builder()
                .id(roadmap.getId())
                .clientName(roadmap.getClientName())
                .clientLogo(roadmap.getClientLogo())
                .description(roadmap.getDescription())
                .category(roadmap.getCategory())
                .owner(UserResponse.from(roadmap.getOwner()))
                .linkedBoardId(roadmap.getLinkedBoard() != null ? roadmap.getLinkedBoard().getId() : null)
                .linkedBoardName(roadmap.getLinkedBoard() != null ? roadmap.getLinkedBoard().getName() : null)
                .itemCount(roadmap.getItems().size())
                .createdAt(roadmap.getCreatedAt())
                .build();
    }
}
