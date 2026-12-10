package com.workspace.saas.service;

import com.workspace.saas.domain.entity.TeamMember;
import com.workspace.saas.domain.entity.UserAccount;
import com.workspace.saas.domain.entity.Workspace;
import com.workspace.saas.domain.enums.ActivityEntityType;
import com.workspace.saas.domain.enums.BillingCycle;
import com.workspace.saas.domain.enums.MemberStatus;
import com.workspace.saas.domain.enums.Permission;
import com.workspace.saas.domain.enums.SubscriptionPlanId;
import com.workspace.saas.domain.enums.WorkspaceRole;
import com.workspace.saas.domain.util.IdGenerator;
import com.workspace.saas.dto.WorkspaceDtos.CreateWorkspaceRequest;
import com.workspace.saas.dto.WorkspaceDtos.UpdateWorkspaceRequest;
import com.workspace.saas.dto.WorkspaceDtos.WorkspaceDto;
import com.workspace.saas.dto.WorkspaceDtos.WorkspacePermissionsDto;
import com.workspace.saas.exception.ForbiddenException;
import com.workspace.saas.exception.ResourceNotFoundException;
import com.workspace.saas.repository.ActivityLogRepository;
import com.workspace.saas.repository.AppNotificationRepository;
import com.workspace.saas.repository.BillingInvoiceRepository;
import com.workspace.saas.repository.PaymentMethodRepository;
import com.workspace.saas.repository.ProjectDiscussionRepository;
import com.workspace.saas.repository.ProjectRepository;
import com.workspace.saas.repository.TaskCommentRepository;
import com.workspace.saas.repository.TaskRepository;
import com.workspace.saas.repository.TeamMemberRepository;
import com.workspace.saas.repository.WorkspaceRepository;
import com.workspace.saas.security.RolePermissionRegistry;
import com.workspace.saas.security.TenantSecurityService;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class WorkspaceService {

    private final WorkspaceRepository workspaceRepo;
    private final TeamMemberRepository memberRepo;
    private final ProjectRepository projectRepo;
    private final TaskRepository taskRepo;
    private final TaskCommentRepository commentRepo;
    private final ProjectDiscussionRepository discussionRepo;
    private final ActivityLogRepository activityRepo;
    private final AppNotificationRepository notificationRepo;
    private final BillingInvoiceRepository invoiceRepo;
    private final PaymentMethodRepository paymentMethodRepo;
    private final TenantSecurityService tenantSecurity;
    private final ActivityService activityService;

    public WorkspaceService(
            WorkspaceRepository workspaceRepo,
            TeamMemberRepository memberRepo,
            ProjectRepository projectRepo,
            TaskRepository taskRepo,
            TaskCommentRepository commentRepo,
            ProjectDiscussionRepository discussionRepo,
            ActivityLogRepository activityRepo,
            AppNotificationRepository notificationRepo,
            BillingInvoiceRepository invoiceRepo,
            PaymentMethodRepository paymentMethodRepo,
            TenantSecurityService tenantSecurity,
            ActivityService activityService) {
        this.workspaceRepo = workspaceRepo;
        this.memberRepo = memberRepo;
        this.projectRepo = projectRepo;
        this.taskRepo = taskRepo;
        this.commentRepo = commentRepo;
        this.discussionRepo = discussionRepo;
        this.activityRepo = activityRepo;
        this.notificationRepo = notificationRepo;
        this.invoiceRepo = invoiceRepo;
        this.paymentMethodRepo = paymentMethodRepo;
        this.tenantSecurity = tenantSecurity;
        this.activityService = activityService;
    }

    @Transactional(readOnly = true)
    public List<WorkspaceDto> listMyWorkspaces() {
        UserAccount user = tenantSecurity.requireCurrentUser();
        return workspaceRepo.findAllForUser(user.getId()).stream()
                .map(ws -> {
                    WorkspaceRole role = memberRepo.findByWorkspaceIdAndUserId(ws.getId(), user.getId())
                            .map(TeamMember::getRole)
                            .orElse(WorkspaceRole.MEMBER);
                    return toDto(ws, role);
                })
                .toList();
    }

    @Transactional(readOnly = true)
    public WorkspaceDto getWorkspace(String workspaceId) {
        TeamMember member = tenantSecurity.requirePermission(workspaceId, Permission.WORKSPACE_VIEW);
        Workspace ws = workspaceRepo.findById(workspaceId)
                .orElseThrow(() -> new ResourceNotFoundException("Workspace not found."));
        return toDto(ws, member.getRole());
    }

    @Transactional(readOnly = true)
    public WorkspacePermissionsDto getWorkspacePermissions(String workspaceId) {
        TeamMember member = tenantSecurity.requireWorkspaceMember(workspaceId);
        return new WorkspacePermissionsDto(
                workspaceId,
                member.getRole(),
                RolePermissionRegistry.getPermissionCodes(member.getRole())
        );
    }

    @Transactional
    public WorkspaceDto createWorkspace(CreateWorkspaceRequest request) {
        UserAccount user = tenantSecurity.requireCurrentUser();

        Workspace ws = new Workspace();
        ws.setId(IdGenerator.nextId("workspace"));
        ws.setName(request.name().trim());
        ws.setSlug(IdGenerator.slugify(request.name()));
        ws.setDescription(request.description() != null ? request.description().trim() : "");
        ws.setIndustry(request.industry() != null && !request.industry().isBlank()
                ? request.industry().trim() : "Technology");
        ws.setTimezone(request.timezone() != null && !request.timezone().isBlank()
                ? request.timezone().trim() : "UTC");
        ws.setCreatedAt(Instant.now().toString());
        ws.setOwnerId(user.getId());
        ws.setPlan(SubscriptionPlanId.FREE);
        ws.setBillingCycle(BillingCycle.MONTHLY);
        ws.setAutoRenew(false);
        ws.setBillingEmail(user.getEmail());
        workspaceRepo.save(ws);

        TeamMember ownerMember = new TeamMember();
        ownerMember.setId(IdGenerator.nextId("mem"));
        ownerMember.setWorkspaceId(ws.getId());
        ownerMember.setUserId(user.getId());
        ownerMember.setName(user.getName());
        ownerMember.setEmail(user.getEmail());
        ownerMember.setAvatarInitials(user.getAvatarInitials());
        ownerMember.setJobTitle(user.getJobTitle() != null && !user.getJobTitle().isBlank()
                ? user.getJobTitle() : "Workspace Owner");
        ownerMember.setDepartment("Leadership");
        ownerMember.setRole(WorkspaceRole.OWNER);
        ownerMember.setStatus(MemberStatus.ACTIVE);
        ownerMember.setCapacityHoursPerWeek(40);
        ownerMember.setJoinedAt(LocalDate.now().toString());
        memberRepo.save(ownerMember);

        activityService.log(
                ws.getId(),
                ActivityEntityType.WORKSPACE,
                ws.getId(),
                "Workspace initialized",
                "created workspace",
                ownerMember.getId(),
                user.getName(),
                "Initial tenant environment provisioned"
        );

        return toDto(ws, WorkspaceRole.OWNER);
    }

    @Transactional
    public WorkspaceDto updateWorkspace(String workspaceId, UpdateWorkspaceRequest request) {
        TeamMember member = tenantSecurity.requireWorkspaceMember(workspaceId);
        if (!RolePermissionRegistry.hasPermission(member.getRole(), Permission.SETTINGS_MANAGE)
                && !RolePermissionRegistry.hasPermission(member.getRole(), Permission.WORKSPACE_MANAGE)) {
            throw new ForbiddenException("Insufficient permissions to update workspace settings.");
        }

        Workspace ws = workspaceRepo.findById(workspaceId)
                .orElseThrow(() -> new ResourceNotFoundException("Workspace not found."));

        ws.setName(request.name().trim());
        if (request.slug() != null && !request.slug().isBlank()) {
            ws.setSlug(IdGenerator.slugify(request.slug()));
        }
        if (request.description() != null) {
            ws.setDescription(request.description().trim());
        }
        if (request.industry() != null && !request.industry().isBlank()) {
            ws.setIndustry(request.industry().trim());
        }
        if (request.timezone() != null && !request.timezone().isBlank()) {
            ws.setTimezone(request.timezone().trim());
        }
        if (request.billingEmail() != null) {
            ws.setBillingEmail(request.billingEmail().trim());
        }

        workspaceRepo.save(ws);
        activityService.log(
                workspaceId,
                ActivityEntityType.WORKSPACE,
                workspaceId,
                ws.getName(),
                "updated workspace",
                member.getId(),
                member.getName(),
                "Updated workspace settings"
        );
        return toDto(ws, member.getRole());
    }

    @Transactional
    public void deleteWorkspace(String workspaceId) {
        tenantSecurity.requirePermission(workspaceId, Permission.WORKSPACE_MANAGE);
        Workspace ws = workspaceRepo.findById(workspaceId)
                .orElseThrow(() -> new ResourceNotFoundException("Workspace not found."));

        commentRepo.deleteByWorkspaceId(workspaceId);
        discussionRepo.deleteByWorkspaceId(workspaceId);
        taskRepo.deleteByWorkspaceId(workspaceId);
        projectRepo.deleteByWorkspaceId(workspaceId);
        activityRepo.deleteByWorkspaceId(workspaceId);
        notificationRepo.deleteByWorkspaceId(workspaceId);
        invoiceRepo.deleteByWorkspaceId(workspaceId);
        paymentMethodRepo.deleteByWorkspaceId(workspaceId);
        memberRepo.deleteByWorkspaceId(workspaceId);
        workspaceRepo.delete(ws);
    }

    public static WorkspaceDto toDto(Workspace ws, WorkspaceRole role) {
        return new WorkspaceDto(
                ws.getId(),
                ws.getName(),
                ws.getSlug(),
                ws.getDescription(),
                ws.getIndustry(),
                ws.getTimezone(),
                ws.getCreatedAt(),
                ws.getOwnerId(),
                role,
                ws.getPlan(),
                ws.getBillingCycle(),
                ws.isAutoRenew(),
                ws.getBillingEmail()
        );
    }
}
