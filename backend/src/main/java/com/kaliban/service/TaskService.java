package com.kaliban.service;

import com.kaliban.dto.TaskMoveRequest;
import com.kaliban.dto.TaskRequest;
import com.kaliban.dto.TaskResponse;
import com.kaliban.entity.*;
import com.kaliban.repository.BoardColumnRepository;
import com.kaliban.repository.LabelRepository;
import com.kaliban.repository.TaskRepository;
import com.kaliban.repository.UserRepository;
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
        return TaskResponse.from(task);
    }

    @Transactional
    public TaskResponse updateTask(Long taskId, TaskRequest request, User user) {
        Task task = findTaskWithAccess(taskId, user);
        Board board = task.getColumn().getBoard();

        Set<Long> oldAssigneeIds = task.getAssignees().stream().map(User::getId).collect(java.util.stream.Collectors.toSet());

        task.setTitle(request.getTitle());
        task.setDescription(request.getDescription());
        task.setPriority(request.getPriority());
        task.setDueDate(request.getDueDate());

        // Changement de colonne si necessaire
        if (!task.getColumn().getId().equals(request.getColumnId())) {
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
        activityService.logTaskMoved(board, user, task, sourceColumn.getName(), targetColumn.getName());

        return TaskResponse.from(task);
    }

    @Transactional
    public void deleteTask(Long taskId, User user) {
        Task task = findTaskWithAccess(taskId, user);
        BoardColumn column = task.getColumn();
        Board board = column.getBoard();
        String taskTitle = task.getTitle();
        Long deletedTaskId = task.getId();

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
}
