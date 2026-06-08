package com.trackway.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

import java.util.Set;

@Data
public class BoardRequest {

    @NotBlank(message = "Le nom du board est obligatoire")
    private String name;

    private String description;

    private String logo;

    private String category;

    private Set<Long> memberIds;

    private Boolean createLinkedRoadmap;

    private String clientName;

    private String roadmapDescription;
}
