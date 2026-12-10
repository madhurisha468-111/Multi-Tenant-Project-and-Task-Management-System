package com.workspace.saas.service;

import com.workspace.saas.domain.entity.Project;
import com.workspace.saas.domain.entity.Task;
import com.workspace.saas.domain.entity.TaskComment;
import com.workspace.saas.domain.entity.TaskSubtask;
import com.workspace.saas.domain.entity.TeamMember;
import com.workspace.saas.domain.enums.ActivityEntityType;
import com.workspace.saas.domain.enums.NotificationType;
import com.workspace.saas.domain.enums.Permission;
import com.workspace.saas.domain.enums.PriorityLevel;
import com.workspace.saas.domain.enums.TaskStatus;
import com.workspace.saas.domain.util.IdGenerator;
import com.workspace.saas.dto.DomainDtos.CreateCommentRequest;
import com.workspace.saas.dto.DomainDtos.CreateTaskRequest;
import com.workspace.saas.dto.DomainDtos.MoveTaskRequest;
import com.workspace.saas.dto.DomainDtos.SubtaskDto;
import com.workspace.saas.dto.DomainDtos.UpdateTaskRequest;
import com.workspace.saas.exception.ResourceNotFoundException;
import com.workspace.saas.repository.ProjectRepository;
import com.workspace.saas.repository.TaskCommentRepository;
import com.workspace.saas.repository.TaskRepository;
import com.workspace.saas.security.TenantSecurityService;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Objects;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class TaskService {

    private final TaskRepository taskRepo;
    private final ProjectRepository projectRepo;
    private final TaskCommentRepository commentRepo;
    private final TenantSecurityService tenantSecurity;
    private final ActivityService activityService;
    private final NotificationService notificationService;

    public TaskService(
            TaskRepository taskRepo,
            ProjectRepository projectRepo,
            TaskCommentRepository commentRepo,
            TenantSecurityService tenantSecurity,
            ActivityService activityService,
            NotificationService notificationService) {
        this.taskRepo = taskRepo;
        this.projectRepo = projectRepo;
        this.commentRepo = commentRepo;
        this.tenantSecurity = tenantSecurity;
        this.activityService = activityService;
        this.notificationService = notificationService;
    }

    @Transactional(readOnly = true)
    public List<Task> listTasks(
            String workspaceId,
            String projectId,
            TaskStatus status,
            PriorityLevel priority,
            String assigneeId,
            String search) {
        tenantSecurity.requirePermission(workspaceId, Permission.TASK_VIEW);
        String q = search != null ? search.trim().toLowerCase(Locale.ROOT) : "";

        return taskRepo.findByWorkspaceIdOrderByOrderAscCreatedAtDesc(workspaceId).stream()
                .filter(t -> projectId == null || projectId.isBlank() || projectId.equals(t.getProjectId()))
                .filter(t -> status == null || t.getStatus() == status)
                .filter(t -> priority == null || t.getPriority() == priority)
                .filter(t -> {
                    if (assigneeId == null || assigneeId.isBlank()) return true;
                    if ("UNASSIGNED".equalsIgnoreCase(assigneeId)) return t.getAssigneeId() == null;
                    return assigneeId.equals(t.getAssigneeId());
                })
                .filter(t -> q.isEmpty()
                        || t.getTitle().toLowerCase(Locale.ROOT).contains(q)
                        || t.getCode().toLowerCase(Locale.ROOT).contains(q)
                        || t.getLabels().stream().anyMatch(l -> l.toLowerCase(Locale.ROOT).contains(q)))
                .toList();
    }

    @Transactional(readOnly = true)
    public Task getTask(String workspaceId, String taskId) {
        tenantSecurity.requirePermission(workspaceId, Permission.TASK_VIEW);
        return taskRepo.findByIdAndWorkspaceId(taskId, workspaceId)
                .orElseThrow(() -> new ResourceNotFoundException("Task not found."));
    }

    @Transactional
    public Task createTask(String workspaceId, CreateTaskRequest req) {
        TeamMember actor = tenantSecurity.requirePermission(workspaceId, Permission.TASK_CREATE);
        if (req.assigneeId() != null && !req.assigneeId().isBlank()) {
            tenantSecurity.requirePermission(workspaceId, Permission.TASK_ASSIGN);
        }

        Project project = projectRepo.findByIdAndWorkspaceId(req.projectId(), workspaceId)
                .orElseThrow(() -> new ResourceNotFoundException("Project not found in workspace."));

        long existingCount = taskRepo.countByProjectId(project.getId());
        String code = project.getKey() + "-" + (existingCount + 101);
        TaskStatus targetStatus = req.status() != null ? req.status() : TaskStatus.TODO;
        int order = (int) taskRepo.countByWorkspaceIdAndStatus(workspaceId, targetStatus);
        String now = Instant.now().toString();

        Task task = new Task();
        task.setId(IdGenerator.nextId("task"));
        task.setWorkspaceId(workspaceId);
        task.setProjectId(project.getId());
        task.setCode(code);
        task.setTitle(req.title().trim());
        task.setDescription(req.description() != null ? req.description().trim() : "");
        task.setStatus(targetStatus);
        task.setPriority(req.priority() != null ? req.priority() : PriorityLevel.MEDIUM);
        task.setAssigneeId(req.assigneeId() != null && !req.assigneeId().isBlank() ? req.assigneeId() : null);
        task.setReporterId(req.reporterId() != null && !req.reporterId().isBlank() ? req.reporterId() : actor.getId());
        task.setStartDate(req.startDate() != null && !req.startDate().isBlank()
                ? req.startDate() : LocalDate.now().toString());
        task.setDueDate(req.dueDate() != null && !req.dueDate().isBlank()
                ? req.dueDate() : LocalDate.now().plusDays(7).toString());
        task.setLabels(req.labels());
        task.setSubtasks(mapSubtasks(req.subtasks()));
        task.setOrder(order);
        task.setEstimatedHours(req.estimatedHours() != null ? req.estimatedHours() : 4);
        task.setCreatedAt(now);
        task.setUpdatedAt(now);

        Task saved = taskRepo.save(task);
        activityService.log(
                workspaceId,
                ActivityEntityType.TASK,
                saved.getId(),
                saved.getCode() + ": " + saved.getTitle(),
                "created task",
                actor.getId(),
                actor.getName(),
                "Priority " + saved.getPriority() + " • Due " + saved.getDueDate()
        );

        if (req.notifyUserId() != null && !req.notifyUserId().isBlank()) {
            notificationService.push(
                    workspaceId,
                    req.notifyUserId(),
                    "New task created: " + saved.getCode(),
                    actor.getName() + " created \"" + saved.getTitle() + "\"",
                    NotificationType.TASK,
                    "/tasks"
            );
        }
        return saved;
    }

    @Transactional
    public Task updateTask(String workspaceId, String taskId, UpdateTaskRequest req) {
        TeamMember actor = tenantSecurity.requirePermission(workspaceId, Permission.TASK_UPDATE);
        Task task = taskRepo.findByIdAndWorkspaceId(taskId, workspaceId)
                .orElseThrow(() -> new ResourceNotFoundException("Task not found."));

        TaskStatus previousStatus = task.getStatus();
        String previousAssignee = task.getAssigneeId();

        if (req.clearAssignee()) {
            tenantSecurity.requirePermission(workspaceId, Permission.TASK_ASSIGN);
            task.setAssigneeId(null);
        } else if (req.assigneeId() != null && !Objects.equals(req.assigneeId(), previousAssignee)) {
            tenantSecurity.requirePermission(workspaceId, Permission.TASK_ASSIGN);
            task.setAssigneeId(req.assigneeId().isBlank() ? null : req.assigneeId());
        }

        if (req.projectId() != null && !req.projectId().isBlank()) {
            projectRepo.findByIdAndWorkspaceId(req.projectId(), workspaceId)
                    .orElseThrow(() -> new ResourceNotFoundException("Target project not found in workspace."));
            task.setProjectId(req.projectId());
        }
        if (req.title() != null && !req.title().isBlank()) task.setTitle(req.title().trim());
        if (req.description() != null) task.setDescription(req.description().trim());
        if (req.status() != null) task.setStatus(req.status());
        if (req.priority() != null) task.setPriority(req.priority());
        if (req.startDate() != null && !req.startDate().isBlank()) task.setStartDate(req.startDate());
        if (req.dueDate() != null && !req.dueDate().isBlank()) task.setDueDate(req.dueDate());
        if (req.labels() != null) task.setLabels(req.labels());
        if (req.subtasks() != null) task.setSubtasks(mapSubtasks(req.subtasks()));
        if (req.estimatedHours() != null) task.setEstimatedHours(req.estimatedHours());
        if (req.order() != null) task.setOrder(req.order());
        task.setUpdatedAt(Instant.now().toString());

        Task saved = taskRepo.save(task);
        boolean statusChanged = req.status() != null && req.status() != previousStatus;
        activityService.log(
                workspaceId,
                ActivityEntityType.TASK,
                saved.getId(),
                saved.getCode() + ": " + saved.getTitle(),
                statusChanged ? "moved to " + saved.getStatus() : "updated task",
                actor.getId(),
                actor.getName(),
                statusChanged
                        ? "Status changed from " + previousStatus + " to " + saved.getStatus()
                        : "Updated task details (" + saved.getPriority() + " priority)"
        );
        return saved;
    }

    @Transactional
    public Task moveTask(String workspaceId, String taskId, MoveTaskRequest req) {
        TeamMember actor = tenantSecurity.requirePermission(workspaceId, Permission.TASK_UPDATE);
        Task task = taskRepo.findByIdAndWorkspaceId(taskId, workspaceId)
                .orElseThrow(() -> new ResourceNotFoundException("Task not found."));

        TaskStatus previousStatus = task.getStatus();
        task.setStatus(req.status());
        task.setOrder(req.order());
        task.setUpdatedAt(Instant.now().toString());

        Task saved = taskRepo.save(task);
        if (previousStatus != req.status()) {
            activityService.log(
                    workspaceId,
                    ActivityEntityType.TASK,
                    saved.getId(),
                    saved.getCode() + ": " + saved.getTitle(),
                    "moved to " + req.status().name().replace("_", " "),
                    actor.getId(),
                    actor.getName(),
                    "Kanban drag-and-drop status update"
            );
        }
        return saved;
    }

    @Transactional
    public Task toggleSubtask(String workspaceId, String taskId, String subtaskId) {
        TeamMember actor = tenantSecurity.requirePermission(workspaceId, Permission.TASK_UPDATE);
        Task task = taskRepo.findByIdAndWorkspaceId(taskId, workspaceId)
                .orElseThrow(() -> new ResourceNotFoundException("Task not found."));

        TaskSubtask target = task.getSubtasks().stream()
                .filter(s -> s.getId().equals(subtaskId))
                .findFirst()
                .orElseThrow(() -> new ResourceNotFoundException("Subtask not found."));

        boolean wasCompleted = target.isCompleted();
        target.setCompleted(!wasCompleted);
        task.setUpdatedAt(Instant.now().toString());
        Task saved = taskRepo.save(task);

        activityService.log(
                workspaceId,
                ActivityEntityType.TASK,
                saved.getId(),
                saved.getCode() + ": " + saved.getTitle(),
                wasCompleted ? "reopened subtask" : "completed subtask",
                actor.getId(),
                actor.getName(),
                target.getTitle()
        );
        return saved;
    }

    @Transactional
    public void deleteTask(String workspaceId, String taskId) {
        TeamMember actor = tenantSecurity.requirePermission(workspaceId, Permission.TASK_DELETE);
        Task task = taskRepo.findByIdAndWorkspaceId(taskId, workspaceId)
                .orElseThrow(() -> new ResourceNotFoundException("Task not found."));

        commentRepo.deleteByTaskId(taskId);
        taskRepo.delete(task);

        activityService.log(
                workspaceId,
                ActivityEntityType.TASK,
                taskId,
                task.getCode() + ": " + task.getTitle(),
                "deleted task",
                actor.getId(),
                actor.getName(),
                "Removed task from workspace"
        );
    }

    @Transactional(readOnly = true)
    public List<TaskComment> listComments(String workspaceId, String taskId) {
        tenantSecurity.requirePermission(workspaceId, Permission.TASK_VIEW);
        taskRepo.findByIdAndWorkspaceId(taskId, workspaceId)
                .orElseThrow(() -> new ResourceNotFoundException("Task not found."));
        return commentRepo.findByWorkspaceIdAndTaskIdOrderByCreatedAtAsc(workspaceId, taskId);
    }

    @Transactional
    public TaskComment addComment(String workspaceId, String taskId, CreateCommentRequest req) {
        TeamMember actor = tenantSecurity.requirePermission(workspaceId, Permission.TASK_UPDATE);
        Task task = taskRepo.findByIdAndWorkspaceId(taskId, workspaceId)
                .orElseThrow(() -> new ResourceNotFoundException("Task not found."));

        TaskComment comment = new TaskComment();
        comment.setId(IdGenerator.nextId("com"));
        comment.setWorkspaceId(workspaceId);
        comment.setTaskId(taskId);
        comment.setAuthorId(actor.getId());
        comment.setAuthorName(actor.getName());
        comment.setAuthorInitials(actor.getAvatarInitials());
        comment.setContent(req.content().trim());
        comment.setCreatedAt(Instant.now().toString());

        TaskComment saved = commentRepo.save(comment);
        String preview = saved.getContent().length() > 90
                ? saved.getContent().substring(0, 90)
                : saved.getContent();
        activityService.log(
                workspaceId,
                ActivityEntityType.TASK,
                taskId,
                task.getCode() + ": " + task.getTitle(),
                "commented on",
                actor.getId(),
                actor.getName(),
                preview
        );
        return saved;
    }

    private List<TaskSubtask> mapSubtasks(List<SubtaskDto> dtos) {
        List<TaskSubtask> list = new ArrayList<>();
        if (dtos == null) {
            return list;
        }
        for (int i = 0; i < dtos.size(); i++) {
            SubtaskDto dto = dtos.get(i);
            String id = (dto.id() != null && !dto.id().isBlank()) ? dto.id() : IdGenerator.nextId("sub");
            list.add(new TaskSubtask(id, dto.title().trim(), dto.completed(), i));
        }
        return list;
    }
}
