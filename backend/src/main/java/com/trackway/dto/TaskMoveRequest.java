package com.trackway.dto;

import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class TaskMoveRequest {

    @NotNull(message = "La colonne cible est obligatoire")
    private Long columnId;

    @NotNull(message = "La position est obligatoire")
    private Integer position;
}
