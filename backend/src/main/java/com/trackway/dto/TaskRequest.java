package com.trackway.dto;

import com.trackway.entity.Priority;
import com.trackway.entity.RoadmapItemCategory;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.time.LocalDate;
import java.util.Set;

@Data
public class TaskRequest {

    @NotBlank(message = "Le titre est obligatoire")
    private String title;

    private String description;

    @NotNull(message = "La priorite est obligatoire")
    private Priority priority;

    private RoadmapItemCategory category;

    @NotNull(message = "La colonne est obligatoire")
    private Long columnId;

    private LocalDate dueDate;

    private Set<Long> assigneeIds;

    private Set<Long> labelIds;
}
