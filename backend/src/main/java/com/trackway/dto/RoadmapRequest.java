package com.trackway.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class RoadmapRequest {

    @NotBlank(message = "Le nom du client est obligatoire")
    private String clientName;

    private String clientLogo;

    private String description;

    private String category;
}
