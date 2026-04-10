package com.kaliban.dto;

import com.kaliban.entity.RoadmapItemCategory;
import com.kaliban.entity.RoadmapItemStatus;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.time.LocalDate;

@Data
public class RoadmapItemRequest {

    @NotBlank(message = "Le titre est obligatoire")
    private String title;

    private String description;

    @NotNull(message = "La categorie est obligatoire")
    private RoadmapItemCategory category;

    @NotNull(message = "Le statut est obligatoire")
    private RoadmapItemStatus status;

    private LocalDate startDate;

    private LocalDate endDate;
}
