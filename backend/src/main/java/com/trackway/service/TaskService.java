package com.trackway.service;

import com.trackway.dto.TaskMoveRequest;
import com.trackway.dto.TaskRequest;
import com.trackway.dto.TaskResponse;
import com.trackway.entity.*;
import com.trackway.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashSet;
import java.util.Set;
import java.util.List;

@Service
@RequiredArgsConstructor
public class TaskService {

    private final TaskRepository taskRepository;
    private final BoardColumnRepository columnRepository;
    private final UserRepository userRepository;
    private final LabelRepository labelRepository;
    private final RoadmapItemRepository roadmapItemRepository;
    private final BoardService boardService;
    private final ActivityService activityService;

    @Transactional
    public TaskResponse createTask(Long boardId, TaskRequest request, User user) {
        Board board = boardService.findBoardWithAccess(boardId, user);

        BoardColumn column = columnRepository.findById(request.getColumnId())
                .orElseThrow(() -> new IllegalArgumentException("Colonne non trouvee"));

        int nextPosition = column.getTasks().size();

        Task task = Task.builder()
                .title(request.getTitle())
                .description(request.getDescription())
                .priority(request.getPriority())
                .category(request.getCategory() != null ? request.getCategory() : RoadmapItemCategory.FONCTIONNALITE)
                .position(nextPosition)
                .dueDate(request.getDueDate())
                .column(column)
                .build();

        if (request.getAssigneeIds() != null && !request.getAssigneeIds().isEmpty()) {
            task.setAssignees(new HashSet<>(userRepository.findAllById(request.getAssigneeIds())));
        }
        if (request.getLabelIds() != null && !request.getLabelIds().isEmpty()) {
            task.setLabels(new HashSet<>(labelRepository.findAllById(request.getLabelIds())));
        }

        taskRepository.save(task);
        activityService.logTaskCreated(board, user, task);

        // Auto-sync : creer un RoadmapItem si le board a une roadmap liee
        syncCreateRoadmapItem(board, task, column);

        return TaskResponse.from(task);
    }

    @Transactional
    public TaskResponse updateTask(Long taskId, TaskRequest request, User user) {
        Task task = findTaskWithAccess(taskId, user);
        Board board = task.getColumn().getBoard();

        Set<Long> oldAssigneeIds = task.getAssignees().stream().map(User::getId).collect(java.util.stream.Collectors.toSet());

        RoadmapItemCategory oldCategory = task.getCategory();
        task.setTitle(request.getTitle());
        task.setDescription(request.getDescription());
        task.setPriority(request.getPriority());
        if (request.getCategory() != null) {
            task.setCategory(request.getCategory());
        }
        boolean categoryChanged = request.getCategory() != null && request.getCategory() != oldCategory;
        task.setDueDate(request.getDueDate());

        // Changement de colonne si necessaire
        boolean columnChanged = !task.getColumn().getId().equals(request.getColumnId());
        if (columnChanged) {
            BoardColumn newColumn = columnRepository.findById(request.getColumnId())
                    .orElseThrow(() -> new IllegalArgumentException("Colonne non trouvee"));
            task.setColumn(newColumn);
            task.setPosition(newColumn.getTasks().size());
        }

        if (request.getAssigneeIds() != null) {
            task.setAssignees(new HashSet<>(userRepository.findAllById(request.getAssigneeIds())));
        }
        if (request.getLabelIds() != null) {
            task.setLabels(new HashSet<>(labelRepository.findAllById(request.getLabelIds())));
        }

        taskRepository.save(task);

        if (columnChanged) {
            syncUpdateRoadmapItemStatus(board, task);
        }
        if (categoryChanged) {
            syncUpdateRoadmapItemCategory(board, task);
        }

        activityService.logTaskUpdated(board, user, task);

        // Log new assignments
        if (request.getAssigneeIds() != null) {
            Set<User> newAssignees = task.getAssignees().stream()
                    .filter(a -> !oldAssigneeIds.contains(a.getId()))
                    .collect(java.util.stream.Collectors.toSet());
            if (!newAssignees.isEmpty()) {
                activityService.logTaskAssigned(board, user, task, newAssignees);
            }
        }

        return TaskResponse.from(task);
    }

    @Transactional
    public TaskResponse moveTask(Long taskId, TaskMoveRequest request, User user) {
        Task task = findTaskWithAccess(taskId, user);

        BoardColumn targetColumn = columnRepository.findById(request.getColumnId())
                .orElseThrow(() -> new IllegalArgumentException("Colonne non trouvee"));

        BoardColumn sourceColumn = task.getColumn();
        int oldPosition = task.getPosition();
        int newPosition = request.getPosition();

        if (sourceColumn.getId().equals(targetColumn.getId())) {
            // Deplacement dans la meme colonne
            List<Task> tasks = sourceColumn.getTasks();
            if (oldPosition < newPosition) {
                for (Task t : tasks) {
                    if (t.getPosition() > oldPosition && t.getPosition() <= newPosition) {
                        t.setPosition(t.getPosition() - 1);
                    }
                }
            } else {
                for (Task t : tasks) {
                    if (t.getPosition() >= newPosition && t.getPosition() < oldPosition) {
                        t.setPosition(t.getPosition() + 1);
                    }
                }
            }
            task.setPosition(newPosition);
        } else {
            // Deplacement vers une autre colonne
            // Fermer le trou dans la colonne source
            for (Task t : sourceColumn.getTasks()) {
                if (t.getPosition() > oldPosition) {
                    t.setPosition(t.getPosition() - 1);
                }
            }
            // Ouvrir un espace dans la colonne cible
            for (Task t : targetColumn.getTasks()) {
                if (t.getPosition() >= newPosition) {
                    t.setPosition(t.getPosition() + 1);
                }
            }
            task.setColumn(targetColumn);
            task.setPosition(newPosition);
        }

        columnRepository.save(sourceColumn);
        if (!sourceColumn.getId().equals(targetColumn.getId())) {
            columnRepository.save(targetColumn);
        }
        taskRepository.save(task);

        Board board = targetColumn.getBoard();

        if (!sourceColumn.getId().equals(targetColumn.getId())) {
            syncUpdateRoadmapItemStatus(board, task);
        }

        activityService.logTaskMoved(board, user, task, sourceColumn.getName(), targetColumn.getName());

        return TaskResponse.from(task);
    }

    @Transactional
    public void deleteTask(Long taskId, User user) {
        deleteTask(taskId, user, true);
    }

    @Transactional
    public void deleteTask(Long taskId, User user, boolean syncRoadmap) {
        Task task = findTaskWithAccess(taskId, user);
        BoardColumn column = task.getColumn();
        Board board = column.getBoard();
        String taskTitle = task.getTitle();
        Long deletedTaskId = task.getId();

        // Auto-sync : supprimer les RoadmapItems lies dans la roadmap liee
        if (syncRoadmap) {
            syncDeleteRoadmapItems(board, task);
        }

        column.getTasks().remove(task);
        // Recalculer les positions
        for (int i = 0; i < column.getTasks().size(); i++) {
            column.getTasks().get(i).setPosition(i);
        }
        columnRepository.save(column);

        activityService.logTaskDeleted(board, user, taskTitle, deletedTaskId);
    }

    public TaskResponse getTask(Long taskId, User user) {
        return TaskResponse.from(findTaskWithAccess(taskId, user));
    }

    private Task findTaskWithAccess(Long taskId, User user) {
        Task task = taskRepository.findById(taskId)
                .orElseThrow(() -> new IllegalArgumentException("Tache non trouvee"));
        boardService.findBoardWithAccess(task.getColumn().getBoard().getId(), user);
        return task;
    }

    // --- Sync board -> roadmap ---

    private void syncCreateRoadmapItem(Board board, Task task, BoardColumn column) {
        Roadmap roadmap = board.getLinkedRoadmap();
        if (roadmap == null) return;

        RoadmapItemStatus status = mapColumnToStatus(column.getName());

        RoadmapItem item = RoadmapItem.builder()
                .title(task.getTitle())
                .description(task.getDescription())
                .category(task.getCategory() != null ? task.getCategory() : RoadmapItemCategory.FONCTIONNALITE)
                .status(status)
                .position(roadmap.getItems().size())
                .roadmap(roadmap)
                .build();
        item.getLinkedTasks().add(task);
        roadmapItemRepository.save(item);
    }

    private void syncDeleteRoadmapItems(Board board, Task task) {
        Roadmap roadmap = board.getLinkedRoadmap();
        if (roadmap == null) return;

        List<RoadmapItem> items = roadmapItemRepository.findByLinkedTaskAndRoadmap(task.getId(), roadmap.getId());
        for (RoadmapItem item : items) {
            item.getLinkedTasks().remove(task);
            // Si l'item n'a plus de taches liees, le supprimer
            if (item.getLinkedTasks().isEmpty()) {
                roadmap.getItems().remove(item);
                roadmapItemRepository.delete(item);
            } else {
                roadmapItemRepository.save(item);
            }
        }
    }

    private void syncUpdateRoadmapItemStatus(Board board, Task task) {
        Roadmap roadmap = board.getLinkedRoadmap();
        if (roadmap == null) return;

        List<RoadmapItem> items = roadmapItemRepository.findByLinkedTaskAndRoadmap(task.getId(), roadmap.getId());
        for (RoadmapItem item : items) {
            RoadmapItemStatus aggregated = aggregateStatus(item);
            if (aggregated != null && aggregated != item.getStatus()) {
                item.setStatus(aggregated);
                roadmapItemRepository.save(item);
            }
        }
    }

    private void syncUpdateRoadmapItemCategory(Board board, Task task) {
        Roadmap roadmap = board.getLinkedRoadmap();
        if (roadmap == null) return;

        List<RoadmapItem> items = roadmapItemRepository.findByLinkedTaskAndRoadmap(task.getId(), roadmap.getId());
        for (RoadmapItem item : items) {
            if (task.getCategory() != null && task.getCategory() != item.getCategory()) {
                item.setCategory(task.getCategory());
                roadmapItemRepository.save(item);
            }
        }
    }

    private RoadmapItemStatus aggregateStatus(RoadmapItem item) {
        if (item.getLinkedTasks() == null || item.getLinkedTasks().isEmpty()) return null;

        boolean allLivre = true;
        boolean anyEnCours = false;
        boolean anyPlanifie = false;

        for (Task t : item.getLinkedTasks()) {
            RoadmapItemStatus s = mapColumnToStatus(t.getColumn().getName());
            if (s != RoadmapItemStatus.LIVRE) allLivre = false;
            if (s == RoadmapItemStatus.EN_COURS) anyEnCours = true;
            if (s == RoadmapItemStatus.PLANIFIE) anyPlanifie = true;
        }

        if (allLivre) return RoadmapItemStatus.LIVRE;
        if (anyEnCours) return RoadmapItemStatus.EN_COURS;
        if (anyPlanifie) return RoadmapItemStatus.PLANIFIE;
        return RoadmapItemStatus.EN_COURS;
    }

    private RoadmapItemStatus mapColumnToStatus(String columnName) {
        return switch (columnName.toLowerCase()) {
            case "en cours", "en revue" -> RoadmapItemStatus.EN_COURS;
            case "termine" -> RoadmapItemStatus.LIVRE;
            default -> RoadmapItemStatus.PLANIFIE;
        };
    }
}
