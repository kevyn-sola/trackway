package com.trackway.dto;

import com.trackway.entity.RoadmapItem;
import com.trackway.entity.RoadmapItemCategory;
import com.trackway.entity.RoadmapItemStatus;
import com.trackway.entity.Task;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;

import java.time.LocalDate;
import java.util.List;
import java.util.Set;

@Data
@Builder
@AllArgsConstructor
public class RoadmapItemResponse {
    private Long id;
    private String title;
    private String description;
    private RoadmapItemCategory category;
    private RoadmapItemStatus status;
    private Integer position;
    private LocalDate startDate;
    private LocalDate endDate;
    private int totalTasks;
    private int completedTasks;
    private int progressPercent;
    private List<LinkedTaskInfo> linkedTasks;

    public static RoadmapItemResponse from(RoadmapItem item) {
        Set<Task> tasks = item.getLinkedTasks();
        int total = tasks.size();
        int completed = (int) tasks.stream()
                .filter(t -> t.getColumn().getName().equalsIgnoreCase("Termine"))
                .count();
        int progress = total > 0 ? (completed * 100) / total : 0;

        return RoadmapItemResponse.builder()
                .id(item.getId())
                .title(item.getTitle())
                .description(item.getDescription())
                .category(item.getCategory())
                .status(item.getStatus())
                .position(item.getPosition())
                .startDate(item.getStartDate())
                .endDate(item.getEndDate())
                .totalTasks(total)
                .completedTasks(completed)
                .progressPercent(progress)
                .linkedTasks(tasks.stream().map(t -> new LinkedTaskInfo(
                        t.getId(),
                        t.getTitle(),
                        t.getColumn().getName()
                )).toList())
                .build();
    }

    @Data
    @AllArgsConstructor
    public static class LinkedTaskInfo {
        private Long id;
        private String title;
        private String columnName;
    }
}
