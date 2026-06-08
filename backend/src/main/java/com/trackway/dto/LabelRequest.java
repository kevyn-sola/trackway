package com.trackway.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class LabelRequest {

    @NotBlank(message = "Le nom du label est obligatoire")
    private String name;

    @NotBlank(message = "La couleur est obligatoire")
    private String color;
}
