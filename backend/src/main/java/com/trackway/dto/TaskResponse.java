package com.trackway.dto;

import com.trackway.entity.Priority;
import com.trackway.entity.RoadmapItemCategory;
import com.trackway.entity.Task;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Set;
import java.util.stream.Collectors;

@Data
@Builder
@AllArgsConstructor
public class TaskResponse {
    private Long id;
    private String title;
    private String description;
    private Priority priority;
    private RoadmapItemCategory category;
    private Integer position;
    private Long columnId;
    private LocalDate dueDate;
    private Set<UserResponse> assignees;
    private Set<LabelResponse> labels;
    private LocalDateTime createdAt;

    public static TaskResponse from(Task task) {
        return TaskResponse.builder()
                .id(task.getId())
                .title(task.getTitle())
                .description(task.getDescription())
                .priority(task.getPriority())
                .category(task.getCategory())
                .position(task.getPosition())
                .columnId(task.getColumn().getId())
                .dueDate(task.getDueDate())
                .assignees(task.getAssignees().stream().map(UserResponse::from).collect(Collectors.toSet()))
                .labels(task.getLabels().stream().map(LabelResponse::from).collect(Collectors.toSet()))
                .createdAt(task.getCreatedAt())
                .build();
    }
}
