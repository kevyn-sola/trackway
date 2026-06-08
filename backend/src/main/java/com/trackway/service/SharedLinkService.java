package com.trackway.service;

import com.trackway.dto.*;
import com.trackway.entity.Roadmap;
import com.trackway.entity.Role;
import com.trackway.entity.SharedLink;
import com.trackway.entity.User;
import com.trackway.repository.RoadmapRepository;
import com.trackway.repository.SharedLinkRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class SharedLinkService {

    private final SharedLinkRepository sharedLinkRepository;
    private final RoadmapRepository roadmapRepository;
    private final PasswordEncoder passwordEncoder;

    @Transactional
    public SharedLinkResponse createLink(Long roadmapId, SharedLinkRequest request, User user) {
        Roadmap roadmap = findRoadmapWithAccess(roadmapId, user);

        SharedLink link = SharedLink.builder()
                .roadmap(roadmap)
                .expiresAt(request.getExpiresAt())
                .active(true)
                .build();

        if (request.getPassword() != null && !request.getPassword().isBlank()) {
            link.setPassword(passwordEncoder.encode(request.getPassword()));
        }

        sharedLinkRepository.save(link);
        return SharedLinkResponse.from(link);
    }

    @Transactional(readOnly = true)
    public List<SharedLinkResponse> getLinks(Long roadmapId, User user) {
        findRoadmapWithAccess(roadmapId, user);
        return sharedLinkRepository.findByRoadmapIdOrderByCreatedAtDesc(roadmapId).stream()
                .map(SharedLinkResponse::from)
                .toList();
    }

    @Transactional
    public void revokeLink(Long linkId, User user) {
        SharedLink link = sharedLinkRepository.findById(linkId)
                .orElseThrow(() -> new IllegalArgumentException("Lien non trouve"));
        findRoadmapWithAccess(link.getRoadmap().getId(), user);
        link.setActive(false);
        sharedLinkRepository.save(link);
    }

    @Transactional
    public void deleteLink(Long linkId, User user) {
        SharedLink link = sharedLinkRepository.findById(linkId)
                .orElseThrow(() -> new IllegalArgumentException("Lien non trouve"));
        findRoadmapWithAccess(link.getRoadmap().getId(), user);
        sharedLinkRepository.delete(link);
    }

    @Transactional(readOnly = true)
    public RoadmapResponse getSharedRoadmap(String token, String password) {
        SharedLink link = sharedLinkRepository.findByToken(token)
                .orElseThrow(() -> new IllegalArgumentException("Lien invalide"));

        if (!link.isActive()) {
            throw new IllegalArgumentException("Ce lien a ete revoque");
        }

        if (link.getExpiresAt() != null && link.getExpiresAt().isBefore(LocalDateTime.now())) {
            throw new IllegalArgumentException("Ce lien a expire");
        }

        if (link.getPassword() != null) {
            if (password == null || !passwordEncoder.matches(password, link.getPassword())) {
                throw new IllegalArgumentException("Mot de passe incorrect");
            }
        }

        return RoadmapResponse.from(link.getRoadmap());
    }

    @Transactional(readOnly = true)
    public boolean isPasswordRequired(String token) {
        SharedLink link = sharedLinkRepository.findByToken(token)
                .orElseThrow(() -> new IllegalArgumentException("Lien invalide"));

        if (!link.isActive()) {
            throw new IllegalArgumentException("Ce lien a ete revoque");
        }

        if (link.getExpiresAt() != null && link.getExpiresAt().isBefore(LocalDateTime.now())) {
            throw new IllegalArgumentException("Ce lien a expire");
        }

        return link.getPassword() != null;
    }

    private Roadmap findRoadmapWithAccess(Long id, User user) {
        Roadmap roadmap = roadmapRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Roadmap non trouvee"));

        boolean hasAccess = roadmap.getOwner().getId().equals(user.getId())
                || user.getRole() == Role.ADMIN;

        if (!hasAccess) {
            throw new IllegalArgumentException("Acces refuse a cette roadmap");
        }
        return roadmap;
    }
}
