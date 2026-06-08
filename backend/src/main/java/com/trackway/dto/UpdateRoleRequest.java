package com.trackway.dto;

import com.trackway.entity.Role;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class UpdateRoleRequest {

    @NotNull(message = "Le role est obligatoire")
    private Role role;
}
