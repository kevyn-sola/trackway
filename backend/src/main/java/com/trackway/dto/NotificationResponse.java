package com.trackway.dto;

import com.trackway.entity.ActivityType;
import com.trackway.entity.Notification;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;

@Data
@Builder
@AllArgsConstructor
public class NotificationResponse {
    private Long id;
    private ActivityType type;
    private String message;
    private Long boardId;
    private String boardName;
    private Long taskId;
    private String taskTitle;
    private String actorFirstName;
    private String actorLastName;
    private boolean read;
    private LocalDateTime createdAt;

    public static NotificationResponse from(Notification n) {
        return NotificationResponse.builder()
                .id(n.getId())
                .type(n.getType())
                .message(n.getMessage())
                .boardId(n.getBoardId())
                .boardName(n.getBoardName())
                .taskId(n.getTaskId())
                .taskTitle(n.getTaskTitle())
                .actorFirstName(n.getActor().getFirstName())
                .actorLastName(n.getActor().getLastName())
                .read(n.isRead())
                .createdAt(n.getCreatedAt())
                .build();
    }
}
