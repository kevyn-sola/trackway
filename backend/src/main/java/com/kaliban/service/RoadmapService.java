package com.kaliban.service;

import com.kaliban.dto.*;
import com.kaliban.entity.Roadmap;
import com.kaliban.entity.RoadmapItem;
import com.kaliban.entity.Role;
import com.kaliban.entity.User;
import com.kaliban.repository.RoadmapItemRepository;
import com.kaliban.repository.RoadmapRepository;
import com.kaliban.repository.TaskRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashSet;
import java.util.List;

@Service
@RequiredArgsConstructor
public class RoadmapService {

    private final RoadmapRepository roadmapRepository;
    private final RoadmapItemRepository itemRepository;
    private final TaskRepository taskRepository;

    public List<RoadmapResponse> getRoadmaps(User user) {
        List<Roadmap> roadmaps = user.getRole() == Role.ADMIN
                ? roadmapRepository.findAll()
                : roadmapRepository.findByOwner(user);
        return roadmaps.stream().map(RoadmapResponse::summary).toList();
    }

    @Transactional
    public RoadmapResponse createRoadmap(RoadmapRequest request, User user) {
        Roadmap roadmap = Roadmap.builder()
                .clientName(request.getClientName())
                .clientLogo(request.getClientLogo())
                .description(request.getDescription())
                .owner(user)
                .build();
        roadmapRepository.save(roadmap);
        return RoadmapResponse.from(roadmap);
    }

    @Transactional(readOnly = true)
    public RoadmapResponse getRoadmap(Long id, User user) {
        Roadmap roadmap = findWithAccess(id, user);
        return RoadmapResponse.from(roadmap);
    }

    @Transactional
    public RoadmapResponse updateRoadmap(Long id, RoadmapRequest request, User user) {
        Roadmap roadmap = findWithAccess(id, user);
        roadmap.setClientName(request.getClientName());
        roadmap.setClientLogo(request.getClientLogo());
        roadmap.setDescription(request.getDescription());
        roadmapRepository.save(roadmap);
        return RoadmapResponse.from(roadmap);
    }

    @Transactional
    public void deleteRoadmap(Long id, User user) {
        Roadmap roadmap = findWithAccess(id, user);
        roadmapRepository.delete(roadmap);
    }

    // --- Items ---

    @Transactional
    public RoadmapItemResponse addItem(Long roadmapId, RoadmapItemRequest request, User user) {
        Roadmap roadmap = findWithAccess(roadmapId, user);
        int nextPosition = roadmap.getItems().size();

        RoadmapItem item = RoadmapItem.builder()
                .title(request.getTitle())
                .description(request.getDescription())
                .category(request.getCategory())
                .status(request.getStatus())
                .startDate(request.getStartDate())
                .endDate(request.getEndDate())
                .position(nextPosition)
                .roadmap(roadmap)
                .build();

        itemRepository.save(item);
        return RoadmapItemResponse.from(item);
    }

    @Transactional
    public RoadmapItemResponse updateItem(Long itemId, RoadmapItemRequest request, User user) {
        RoadmapItem item = findItemWithAccess(itemId, user);
        item.setTitle(request.getTitle());
        item.setDescription(request.getDescription());
        item.setCategory(request.getCategory());
        item.setStatus(request.getStatus());
        item.setStartDate(request.getStartDate());
        item.setEndDate(request.getEndDate());
        itemRepository.save(item);
        return RoadmapItemResponse.from(item);
    }

    @Transactional
    public void deleteItem(Long itemId, User user) {
        RoadmapItem item = findItemWithAccess(itemId, user);
        Roadmap roadmap = item.getRoadmap();
        roadmap.getItems().remove(item);
        for (int i = 0; i < roadmap.getItems().size(); i++) {
            roadmap.getItems().get(i).setPosition(i);
        }
        roadmapRepository.save(roadmap);
    }

    @Transactional
    public List<RoadmapItemResponse> reorderItems(Long roadmapId, List<Long> itemIds, User user) {
        Roadmap roadmap = findWithAccess(roadmapId, user);
        var itemMap = new java.util.HashMap<Long, RoadmapItem>();
        roadmap.getItems().forEach(item -> itemMap.put(item.getId(), item));

        for (int i = 0; i < itemIds.size(); i++) {
            RoadmapItem item = itemMap.get(itemIds.get(i));
            if (item != null) {
                item.setPosition(i);
            }
        }
        roadmapRepository.save(roadmap);
        return roadmap.getItems().stream()
                .sorted((a, b) -> a.getPosition().compareTo(b.getPosition()))
                .map(RoadmapItemResponse::from)
                .toList();
    }

    // --- Liaison taches ---

    @Transactional
    public RoadmapItemResponse linkTasks(Long itemId, LinkTasksRequest request, User user) {
        RoadmapItem item = findItemWithAccess(itemId, user);
        item.setLinkedTasks(new HashSet<>(taskRepository.findAllById(request.getTaskIds())));
        itemRepository.save(item);
        return RoadmapItemResponse.from(item);
    }

    @Transactional
    public RoadmapItemResponse unlinkTask(Long itemId, Long taskId, User user) {
        RoadmapItem item = findItemWithAccess(itemId, user);
        item.getLinkedTasks().removeIf(t -> t.getId().equals(taskId));
        itemRepository.save(item);
        return RoadmapItemResponse.from(item);
    }

    // --- Helpers ---

    private Roadmap findWithAccess(Long id, User user) {
        Roadmap roadmap = roadmapRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Roadmap non trouvee"));

        boolean hasAccess = roadmap.getOwner().getId().equals(user.getId())
                || user.getRole() == Role.ADMIN;

        if (!hasAccess) {
            throw new IllegalArgumentException("Acces refuse a cette roadmap");
        }
        return roadmap;
    }

    private RoadmapItem findItemWithAccess(Long itemId, User user) {
        RoadmapItem item = itemRepository.findById(itemId)
                .orElseThrow(() -> new IllegalArgumentException("Item non trouve"));
        findWithAccess(item.getRoadmap().getId(), user);
        return item;
    }
}
