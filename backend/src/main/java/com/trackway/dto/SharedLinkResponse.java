package com.trackway.dto;

import com.trackway.entity.SharedLink;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;

@Data
@Builder
@AllArgsConstructor
public class SharedLinkResponse {
    private Long id;
    private String token;
    private Long roadmapId;
    private LocalDateTime expiresAt;
    private boolean hasPassword;
    private boolean active;
    private LocalDateTime createdAt;

    public static SharedLinkResponse from(SharedLink link) {
        return SharedLinkResponse.builder()
                .id(link.getId())
                .token(link.getToken())
                .roadmapId(link.getRoadmap().getId())
                .expiresAt(link.getExpiresAt())
                .hasPassword(link.getPassword() != null)
                .active(link.isActive())
                .createdAt(link.getCreatedAt())
                .build();
    }
}
