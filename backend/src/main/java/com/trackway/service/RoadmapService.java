package com.trackway.service;

import com.trackway.dto.*;
import com.trackway.entity.*;
import com.trackway.repository.BoardColumnRepository;
import com.trackway.repository.RoadmapItemRepository;
import com.trackway.repository.RoadmapRepository;
import com.trackway.repository.TaskRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class RoadmapService {

    private final RoadmapRepository roadmapRepository;
    private final RoadmapItemRepository itemRepository;
    private final TaskRepository taskRepository;
    private final BoardColumnRepository columnRepository;

    @Transactional(readOnly = true)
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
                .category(request.getCategory())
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
        roadmap.setCategory(request.getCategory());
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

        // Auto-sync : creer une Task si la roadmap a un board lie
        syncCreateTask(roadmap, item, request.getStatus());

        itemRepository.save(item);
        return RoadmapItemResponse.from(item);
    }

    @Transactional
    public RoadmapItemResponse updateItem(Long itemId, RoadmapItemRequest request, User user) {
        RoadmapItem item = findItemWithAccess(itemId, user);
        RoadmapItemCategory oldCategory = item.getCategory();
        RoadmapItemStatus oldStatus = item.getStatus();
        item.setTitle(request.getTitle());
        item.setDescription(request.getDescription());
        item.setCategory(request.getCategory());
        item.setStatus(request.getStatus());
        item.setStartDate(request.getStartDate());
        item.setEndDate(request.getEndDate());

        if (request.getCategory() != null && request.getCategory() != oldCategory) {
            for (Task linked : item.getLinkedTasks()) {
                linked.setCategory(request.getCategory());
            }
        }

        if (request.getStatus() != null && request.getStatus() != oldStatus) {
            syncStatusToBoard(item.getRoadmap(), item, request.getStatus());
        }

        itemRepository.save(item);
        return RoadmapItemResponse.from(item);
    }

    @Transactional
    public void deleteItem(Long itemId, User user) {
        RoadmapItem item = findItemWithAccess(itemId, user);
        Roadmap roadmap = item.getRoadmap();

        // Auto-sync : supprimer les taches liees dans le board lie
        syncDeleteTasks(roadmap, item);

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

    // --- Sync roadmap -> board ---

    private void syncCreateTask(Roadmap roadmap, RoadmapItem item, RoadmapItemStatus status) {
        Board board = roadmap.getLinkedBoard();
        if (board == null) return;

        BoardColumn targetColumn = mapStatusToColumn(board, status);
        if (targetColumn == null) return;

        int nextPosition = targetColumn.getTasks().size();

        Task task = Task.builder()
                .title(item.getTitle())
                .description(item.getDescription())
                .priority(Priority.MOYENNE)
                .category(item.getCategory())
                .position(nextPosition)
                .column(targetColumn)
                .build();
        taskRepository.save(task);

        item.getLinkedTasks().add(task);
    }

    private void syncDeleteTasks(Roadmap roadmap, RoadmapItem item) {
        Board board = roadmap.getLinkedBoard();
        if (board == null) return;

        Set<Long> boardColumnIds = board.getColumns().stream()
                .map(BoardColumn::getId)
                .collect(Collectors.toSet());

        // Supprimer les taches liees qui appartiennent au board lie
        Set<Task> tasksToRemove = item.getLinkedTasks().stream()
                .filter(t -> boardColumnIds.contains(t.getColumn().getId()))
                .collect(Collectors.toSet());

        for (Task task : tasksToRemove) {
            BoardColumn column = task.getColumn();
            column.getTasks().remove(task);
            // Recalculer les positions
            for (int i = 0; i < column.getTasks().size(); i++) {
                column.getTasks().get(i).setPosition(i);
            }
            columnRepository.save(column);
        }
        item.getLinkedTasks().removeAll(tasksToRemove);
    }

    private void syncStatusToBoard(Roadmap roadmap, RoadmapItem item, RoadmapItemStatus status) {
        Board board = roadmap.getLinkedBoard();
        if (board == null) return;

        BoardColumn targetColumn = mapStatusToColumn(board, status);
        if (targetColumn == null) return;

        Set<Long> boardColumnIds = board.getColumns().stream()
                .map(BoardColumn::getId)
                .collect(Collectors.toSet());

        for (Task task : item.getLinkedTasks()) {
            BoardColumn currentColumn = task.getColumn();
            if (currentColumn == null || !boardColumnIds.contains(currentColumn.getId())) continue;
            if (currentColumn.getId().equals(targetColumn.getId())) continue;

            currentColumn.getTasks().remove(task);
            for (int i = 0; i < currentColumn.getTasks().size(); i++) {
                currentColumn.getTasks().get(i).setPosition(i);
            }
            columnRepository.save(currentColumn);

            task.setColumn(targetColumn);
            task.setPosition(targetColumn.getTasks().size());
            targetColumn.getTasks().add(task);
            taskRepository.save(task);
        }
    }

    private BoardColumn mapStatusToColumn(Board board, RoadmapItemStatus status) {
        String targetName = switch (status) {
            case EN_COURS -> "En cours";
            case LIVRE -> "Termine";
            default -> "A faire";
        };
        return board.getColumns().stream()
                .filter(c -> c.getName().equalsIgnoreCase(targetName))
                .findFirst()
                .orElse(board.getColumns().isEmpty() ? null : board.getColumns().get(0));
    }
}
