package com.trackway.dto;

import lombok.Data;

import java.time.LocalDateTime;

@Data
public class SharedLinkRequest {
    private LocalDateTime expiresAt;
    private String password;
}
