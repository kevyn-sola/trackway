package com.trackway.dto;

import com.trackway.entity.ActivityLog;
import com.trackway.entity.ActivityType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;

@Data
@Builder
@AllArgsConstructor
public class ActivityLogResponse {
    private Long id;
    private ActivityType type;
    private String description;
    private Long taskId;
    private String taskTitle;
    private String userFirstName;
    private String userLastName;
    private Long userId;
    private LocalDateTime createdAt;

    public static ActivityLogResponse from(ActivityLog log) {
        return ActivityLogResponse.builder()
                .id(log.getId())
                .type(log.getType())
                .description(log.getDescription())
                .taskId(log.getTaskId())
                .taskTitle(log.getTaskTitle())
                .userFirstName(log.getUser().getFirstName())
                .userLastName(log.getUser().getLastName())
                .userId(log.getUser().getId())
                .createdAt(log.getCreatedAt())
                .build();
    }
}
