package com.kaliban.dto;

import com.kaliban.entity.Roadmap;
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
    private UserResponse owner;
    private List<RoadmapItemResponse> items;
    private LocalDateTime createdAt;

    public static RoadmapResponse from(Roadmap roadmap) {
        return RoadmapResponse.builder()
                .id(roadmap.getId())
                .clientName(roadmap.getClientName())
                .clientLogo(roadmap.getClientLogo())
                .description(roadmap.getDescription())
                .owner(UserResponse.from(roadmap.getOwner()))
                .items(roadmap.getItems().stream().map(RoadmapItemResponse::from).toList())
                .createdAt(roadmap.getCreatedAt())
                .build();
    }

    public static RoadmapResponse summary(Roadmap roadmap) {
        return RoadmapResponse.builder()
                .id(roadmap.getId())
                .clientName(roadmap.getClientName())
                .clientLogo(roadmap.getClientLogo())
                .description(roadmap.getDescription())
                .owner(UserResponse.from(roadmap.getOwner()))
                .createdAt(roadmap.getCreatedAt())
                .build();
    }
}
