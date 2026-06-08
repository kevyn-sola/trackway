package com.trackway.controller;

import com.trackway.dto.RoadmapResponse;
import com.trackway.dto.SharedLinkAccessRequest;
import com.trackway.service.SharedLinkService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/shared")
@RequiredArgsConstructor
public class SharedController {

    private final SharedLinkService sharedLinkService;

    @GetMapping("/roadmap/{token}")
    public ResponseEntity<?> getSharedRoadmap(
            @PathVariable String token,
            @RequestParam(required = false) String password
    ) {
        boolean needsPassword = sharedLinkService.isPasswordRequired(token);
        if (needsPassword && password == null) {
            return ResponseEntity.ok(Map.of("passwordRequired", true));
        }
        return ResponseEntity.ok(sharedLinkService.getSharedRoadmap(token, password));
    }

    @PostMapping("/roadmap/{token}")
    public ResponseEntity<RoadmapResponse> accessSharedRoadmap(
            @PathVariable String token,
            @RequestBody SharedLinkAccessRequest request
    ) {
        return ResponseEntity.ok(sharedLinkService.getSharedRoadmap(token, request.getPassword()));
    }
}
