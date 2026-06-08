package com.trackway.dto;

import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.util.Set;

@Data
public class LinkTasksRequest {

    @NotNull(message = "La liste des IDs de taches est obligatoire")
    private Set<Long> taskIds;
}
