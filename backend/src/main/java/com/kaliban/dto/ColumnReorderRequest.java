package com.kaliban.dto;

import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.util.List;

@Data
public class ColumnReorderRequest {

    @NotNull(message = "La liste des IDs de colonnes est obligatoire")
    private List<Long> columnIds;
}
