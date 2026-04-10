package com.kaliban.controller;

import com.kaliban.dto.SharedLinkRequest;
import com.kaliban.dto.SharedLinkResponse;
import com.kaliban.entity.User;
import com.kaliban.service.SharedLinkService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/roadmaps/{roadmapId}/shared-links")
@RequiredArgsConstructor
public class SharedLinkController {

    private final SharedLinkService sharedLinkService;

    @PostMapping
    public ResponseEntity<SharedLinkResponse> createLink(
            @PathVariable Long roadmapId,
            @RequestBody SharedLinkRequest request,
            @AuthenticationPrincipal User user
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(sharedLinkService.createLink(roadmapId, request, user));
    }

    @GetMapping
    public ResponseEntity<List<SharedLinkResponse>> getLinks(
            @PathVariable Long roadmapId,
            @AuthenticationPrincipal User user
    ) {
        return ResponseEntity.ok(sharedLinkService.getLinks(roadmapId, user));
    }

    @PutMapping("/{linkId}/revoke")
    public ResponseEntity<Void> revokeLink(
            @PathVariable Long roadmapId,
            @PathVariable Long linkId,
            @AuthenticationPrincipal User user
    ) {
        sharedLinkService.revokeLink(linkId, user);
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/{linkId}")
    public ResponseEntity<Void> deleteLink(
            @PathVariable Long roadmapId,
            @PathVariable Long linkId,
            @AuthenticationPrincipal User user
    ) {
        sharedLinkService.deleteLink(linkId, user);
        return ResponseEntity.noContent().build();
    }
}
