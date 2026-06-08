package com.trackway.service;

import com.trackway.dto.ActivityLogResponse;
import com.trackway.entity.*;
import com.trackway.repository.ActivityLogRepository;
import com.trackway.repository.NotificationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashSet;
import java.util.List;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class ActivityService {

    private final ActivityLogRepository activityLogRepository;
    private final NotificationRepository notificationRepository;

    @Transactional
    public void log(Board board, User actor, ActivityType type, String description,
                    Long taskId, String taskTitle, Set<User> notifyUsers) {
        ActivityLog log = ActivityLog.builder()
                .board(board)
                .user(actor)
                .type(type)
                .description(description)
                .taskId(taskId)
                .taskTitle(taskTitle)
                .build();
        activityLogRepository.save(log);

        // Create notifications for relevant users (excluding the actor)
        if (notifyUsers != null) {
            for (User recipient : notifyUsers) {
                if (recipient.getId().equals(actor.getId())) continue;
                Notification notification = Notification.builder()
                        .recipient(recipient)
                        .actor(actor)
                        .type(type)
                        .message(description)
                        .boardId(board.getId())
                        .boardName(board.getName())
                        .taskId(taskId)
                        .taskTitle(taskTitle)
                        .build();
                notificationRepository.save(notification);
            }
        }
    }

    @Transactional(readOnly = true)
    public List<ActivityLogResponse> getActivity(Long boardId, ActivityType type,
                                                  Long userId, int limit) {
        return activityLogRepository.findFiltered(boardId, type, userId, PageRequest.of(0, limit))
                .stream()
                .map(ActivityLogResponse::from)
                .toList();
    }

    public void logTaskCreated(Board board, User actor, Task task) {
        Set<User> notify = getBoardUsers(board);
        log(board, actor, ActivityType.TASK_CREATED,
                actor.getFirstName() + " a cree la tache \"" + task.getTitle() + "\"",
                task.getId(), task.getTitle(), notify);
    }

    public void logTaskUpdated(Board board, User actor, Task task) {
        Set<User> notify = new HashSet<>(task.getAssignees());
        notify.addAll(getBoardUsers(board));
        log(board, actor, ActivityType.TASK_UPDATED,
                actor.getFirstName() + " a modifie la tache \"" + task.getTitle() + "\"",
                task.getId(), task.getTitle(), notify);
    }

    public void logTaskMoved(Board board, User actor, Task task,
                             String sourceColumn, String targetColumn) {
        Set<User> notify = new HashSet<>(task.getAssignees());
        String desc = actor.getFirstName() + " a deplace \"" + task.getTitle()
                + "\" de " + sourceColumn + " vers " + targetColumn;
        log(board, actor, ActivityType.TASK_MOVED, desc,
                task.getId(), task.getTitle(), notify);
    }

    public void logTaskDeleted(Board board, User actor, String taskTitle, Long taskId) {
        Set<User> notify = getBoardUsers(board);
        log(board, actor, ActivityType.TASK_DELETED,
                actor.getFirstName() + " a supprime la tache \"" + taskTitle + "\"",
                taskId, taskTitle, notify);
    }

    public void logTaskAssigned(Board board, User actor, Task task, Set<User> assignees) {
        String desc = actor.getFirstName() + " a assigne \"" + task.getTitle() + "\"";
        log(board, actor, ActivityType.TASK_ASSIGNED, desc,
                task.getId(), task.getTitle(), assignees);
    }

    public void logColumnCreated(Board board, User actor, String columnName) {
        Set<User> notify = getBoardUsers(board);
        log(board, actor, ActivityType.COLUMN_CREATED,
                actor.getFirstName() + " a cree la colonne \"" + columnName + "\"",
                null, null, notify);
    }

    public void logColumnDeleted(Board board, User actor, String columnName) {
        Set<User> notify = getBoardUsers(board);
        log(board, actor, ActivityType.COLUMN_DELETED,
                actor.getFirstName() + " a supprime la colonne \"" + columnName + "\"",
                null, null, notify);
    }

    private Set<User> getBoardUsers(Board board) {
        Set<User> users = new HashSet<>(board.getMembers());
        users.add(board.getOwner());
        return users;
    }
}
