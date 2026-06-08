package com.trackway.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class ColumnRequest {

    @NotBlank(message = "Le nom de la colonne est obligatoire")
    private String name;

    private Integer wipLimit;
}
