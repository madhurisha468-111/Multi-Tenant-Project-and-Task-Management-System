package com.workspace.saas.service;

import com.workspace.saas.domain.entity.DiscussionReply;
import com.workspace.saas.domain.entity.Project;
import com.workspace.saas.domain.entity.ProjectDiscussion;
import com.workspace.saas.domain.entity.Task;
import com.workspace.saas.domain.entity.TeamMember;
import com.workspace.saas.domain.enums.ActivityEntityType;
import com.workspace.saas.domain.enums.Permission;
import com.workspace.saas.domain.enums.PriorityLevel;
import com.workspace.saas.domain.enums.ProjectStatus;
import com.workspace.saas.domain.util.IdGenerator;
import com.workspace.saas.dto.DomainDtos.CreateDiscussionRequest;
import com.workspace.saas.dto.DomainDtos.CreateProjectRequest;
import com.workspace.saas.dto.DomainDtos.CreateReplyRequest;
import com.workspace.saas.dto.DomainDtos.UpdateProjectRequest;
import com.workspace.saas.exception.ResourceNotFoundException;
import com.workspace.saas.repository.ProjectDiscussionRepository;
import com.workspace.saas.repository.ProjectRepository;
import com.workspace.saas.repository.TaskCommentRepository;
import com.workspace.saas.repository.TaskRepository;
import com.workspace.saas.security.TenantSecurityService;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Locale;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ProjectService {

    private final ProjectRepository projectRepo;
    private final TaskRepository taskRepo;
    private final TaskCommentRepository commentRepo;
    private final ProjectDiscussionRepository discussionRepo;
    private final TenantSecurityService tenantSecurity;
    private final ActivityService activityService;

    public ProjectService(
            ProjectRepository projectRepo,
            TaskRepository taskRepo,
            TaskCommentRepository commentRepo,
            ProjectDiscussionRepository discussionRepo,
            TenantSecurityService tenantSecurity,
            ActivityService activityService) {
        this.projectRepo = projectRepo;
        this.taskRepo = taskRepo;
        this.commentRepo = commentRepo;
        this.discussionRepo = discussionRepo;
        this.tenantSecurity = tenantSecurity;
        this.activityService = activityService;
    }

    @Transactional(readOnly = true)
    public List<Project> listProjects(String workspaceId, ProjectStatus status, PriorityLevel priority, String search) {
        tenantSecurity.requirePermission(workspaceId, Permission.PROJECT_VIEW);
        String q = search != null ? search.trim().toLowerCase(Locale.ROOT) : "";
        return projectRepo.findByWorkspaceIdOrderByCreatedAtDesc(workspaceId).stream()
                .filter(p -> status == null || p.getStatus() == status)
                .filter(p -> priority == null || p.getPriority() == priority)
                .filter(p -> q.isEmpty()
                        || p.getName().toLowerCase(Locale.ROOT).contains(q)
                        || p.getKey().toLowerCase(Locale.ROOT).contains(q)
                        || p.getDescription().toLowerCase(Locale.ROOT).contains(q))
                .toList();
    }

    @Transactional(readOnly = true)
    public Project getProject(String workspaceId, String projectId) {
        tenantSecurity.requirePermission(workspaceId, Permission.PROJECT_VIEW);
        return projectRepo.findByIdAndWorkspaceId(projectId, workspaceId)
                .orElseThrow(() -> new ResourceNotFoundException("Project not found."));
    }

    @Transactional
    public Project createProject(String workspaceId, CreateProjectRequest req) {
        TeamMember actor = tenantSecurity.requirePermission(workspaceId, Permission.PROJECT_CREATE);
        String now = Instant.now().toString();

        Project p = new Project();
        p.setId(IdGenerator.nextId("proj"));
        p.setWorkspaceId(workspaceId);
        p.setKey(req.key().trim().toUpperCase(Locale.ROOT));
        p.setName(req.name().trim());
        p.setDescription(req.description() != null ? req.description().trim() : "");
        p.setStatus(req.status() != null ? req.status() : ProjectStatus.PLANNING);
        p.setPriority(req.priority() != null ? req.priority() : PriorityLevel.MEDIUM);
        p.setStartDate(req.startDate() != null && !req.startDate().isBlank()
                ? req.startDate() : LocalDate.now().toString());
        p.setDeadline(req.deadline() != null && !req.deadline().isBlank()
                ? req.deadline() : LocalDate.now().plusDays(30).toString());
        p.setManagerId(req.managerId() != null && !req.managerId().isBlank()
                ? req.managerId() : actor.getId());
        p.setMemberIds(req.memberIds() != null && !req.memberIds().isEmpty()
                ? req.memberIds() : List.of(actor.getId()));
        p.setTags(req.tags());
        p.setCreatedAt(now);
        p.setUpdatedAt(now);

        Project saved = projectRepo.save(p);
        activityService.log(
                workspaceId,
                ActivityEntityType.PROJECT,
                saved.getId(),
                saved.getName(),
                "created project",
                actor.getId(),
                actor.getName(),
                "Key " + saved.getKey() + " • Priority " + saved.getPriority()
        );
        return saved;
    }

    @Transactional
    public Project updateProject(String workspaceId, String projectId, UpdateProjectRequest req) {
        TeamMember actor = tenantSecurity.requirePermission(workspaceId, Permission.PROJECT_UPDATE);
        Project p = projectRepo.findByIdAndWorkspaceId(projectId, workspaceId)
                .orElseThrow(() -> new ResourceNotFoundException("Project not found."));

        if (req.key() != null && !req.key().isBlank()) p.setKey(req.key().trim().toUpperCase(Locale.ROOT));
        if (req.name() != null && !req.name().isBlank()) p.setName(req.name().trim());
        if (req.description() != null) p.setDescription(req.description().trim());
        if (req.status() != null) p.setStatus(req.status());
        if (req.priority() != null) p.setPriority(req.priority());
        if (req.startDate() != null && !req.startDate().isBlank()) p.setStartDate(req.startDate());
        if (req.deadline() != null && !req.deadline().isBlank()) p.setDeadline(req.deadline());
        if (req.managerId() != null && !req.managerId().isBlank()) p.setManagerId(req.managerId());
        if (req.memberIds() != null) p.setMemberIds(req.memberIds());
        if (req.tags() != null) p.setTags(req.tags());
        p.setUpdatedAt(Instant.now().toString());

        Project saved = projectRepo.save(p);
        activityService.log(
                workspaceId,
                ActivityEntityType.PROJECT,
                saved.getId(),
                saved.getName(),
                "updated project",
                actor.getId(),
                actor.getName(),
                "Status: " + saved.getStatus() + " • Priority: " + saved.getPriority()
        );
        return saved;
    }

    @Transactional
    public void deleteProject(String workspaceId, String projectId) {
        TeamMember actor = tenantSecurity.requirePermission(workspaceId, Permission.PROJECT_DELETE);
        Project p = projectRepo.findByIdAndWorkspaceId(projectId, workspaceId)
                .orElseThrow(() -> new ResourceNotFoundException("Project not found."));

        List<Task> projectTasks = taskRepo.findByWorkspaceIdAndProjectIdOrderByOrderAscCreatedAtDesc(workspaceId, projectId);
        for (Task t : projectTasks) {
            commentRepo.deleteByTaskId(t.getId());
        }
        taskRepo.deleteByProjectId(projectId);
        discussionRepo.deleteByProjectId(projectId);
        projectRepo.delete(p);

        activityService.log(
                workspaceId,
                ActivityEntityType.PROJECT,
                projectId,
                p.getName(),
                "deleted project",
                actor.getId(),
                actor.getName(),
                "Removed project " + p.getKey() + " and its associated tasks"
        );
    }

    @Transactional(readOnly = true)
    public List<ProjectDiscussion> listDiscussions(String workspaceId, String projectId) {
        tenantSecurity.requirePermission(workspaceId, Permission.PROJECT_VIEW);
        projectRepo.findByIdAndWorkspaceId(projectId, workspaceId)
                .orElseThrow(() -> new ResourceNotFoundException("Project not found."));
        return discussionRepo.findByWorkspaceIdAndProjectIdOrderByPinnedDescCreatedAtDesc(workspaceId, projectId);
    }

    @Transactional
    public ProjectDiscussion createDiscussion(String workspaceId, String projectId, CreateDiscussionRequest req) {
        TeamMember actor = tenantSecurity.requirePermission(workspaceId, Permission.PROJECT_VIEW);
        projectRepo.findByIdAndWorkspaceId(projectId, workspaceId)
                .orElseThrow(() -> new ResourceNotFoundException("Project not found."));

        ProjectDiscussion d = new ProjectDiscussion();
        d.setId(IdGenerator.nextId("disc"));
        d.setWorkspaceId(workspaceId);
        d.setProjectId(projectId);
        d.setAuthorId(actor.getId());
        d.setAuthorName(actor.getName());
        d.setAuthorInitials(actor.getAvatarInitials());
        d.setTitle(req.title().trim());
        d.setContent(req.content().trim());
        d.setPinned(false);
        d.setCreatedAt(Instant.now().toString());

        ProjectDiscussion saved = discussionRepo.save(d);
        String preview = d.getContent().length() > 90 ? d.getContent().substring(0, 90) : d.getContent();
        activityService.log(
                workspaceId,
                ActivityEntityType.PROJECT,
                projectId,
                d.getTitle(),
                "started discussion",
                actor.getId(),
                actor.getName(),
                preview
        );
        return saved;
    }

    @Transactional
    public ProjectDiscussion addReply(String workspaceId, String discussionId, CreateReplyRequest req) {
        TeamMember actor = tenantSecurity.requirePermission(workspaceId, Permission.PROJECT_VIEW);
        ProjectDiscussion d = discussionRepo.findByIdAndWorkspaceId(discussionId, workspaceId)
                .orElseThrow(() -> new ResourceNotFoundException("Discussion not found."));

        DiscussionReply reply = new DiscussionReply();
        reply.setId(IdGenerator.nextId("rep"));
        reply.setDiscussion(d);
        reply.setAuthorId(actor.getId());
        reply.setAuthorName(actor.getName());
        reply.setAuthorInitials(actor.getAvatarInitials());
        reply.setContent(req.content().trim());
        reply.setCreatedAt(Instant.now().toString());
        d.getReplies().add(reply);

        return discussionRepo.save(d);
    }

    @Transactional
    public ProjectDiscussion togglePinDiscussion(String workspaceId, String discussionId) {
        tenantSecurity.requirePermission(workspaceId, Permission.PROJECT_VIEW);
        ProjectDiscussion d = discussionRepo.findByIdAndWorkspaceId(discussionId, workspaceId)
                .orElseThrow(() -> new ResourceNotFoundException("Discussion not found."));
        d.setPinned(!d.isPinned());
        return discussionRepo.save(d);
    }
}
