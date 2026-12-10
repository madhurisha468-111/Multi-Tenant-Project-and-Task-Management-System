package com.workspace.saas.service;

import com.workspace.saas.domain.entity.Project;
import com.workspace.saas.domain.entity.Task;
import com.workspace.saas.domain.entity.TeamMember;
import com.workspace.saas.domain.entity.UserAccount;
import com.workspace.saas.domain.enums.ActivityEntityType;
import com.workspace.saas.domain.enums.MemberStatus;
import com.workspace.saas.domain.enums.Permission;
import com.workspace.saas.domain.enums.WorkspaceRole;
import com.workspace.saas.domain.util.IdGenerator;
import com.workspace.saas.dto.DomainDtos.InviteMemberRequest;
import com.workspace.saas.dto.DomainDtos.UpdateMemberRequest;
import com.workspace.saas.exception.BadRequestException;
import com.workspace.saas.exception.ConflictException;
import com.workspace.saas.exception.ResourceNotFoundException;
import com.workspace.saas.repository.ProjectRepository;
import com.workspace.saas.repository.TaskRepository;
import com.workspace.saas.repository.TeamMemberRepository;
import com.workspace.saas.repository.UserAccountRepository;
import com.workspace.saas.security.TenantSecurityService;
import java.time.LocalDate;
import java.util.List;
import java.util.Locale;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class MemberService {

    private final TeamMemberRepository memberRepo;
    private final UserAccountRepository userRepo;
    private final TaskRepository taskRepo;
    private final ProjectRepository projectRepo;
    private final TenantSecurityService tenantSecurity;
    private final ActivityService activityService;

    public MemberService(
            TeamMemberRepository memberRepo,
            UserAccountRepository userRepo,
            TaskRepository taskRepo,
            ProjectRepository projectRepo,
            TenantSecurityService tenantSecurity,
            ActivityService activityService) {
        this.memberRepo = memberRepo;
        this.userRepo = userRepo;
        this.taskRepo = taskRepo;
        this.projectRepo = projectRepo;
        this.tenantSecurity = tenantSecurity;
        this.activityService = activityService;
    }

    @Transactional(readOnly = true)
    public List<TeamMember> listMembers(String workspaceId) {
        tenantSecurity.requirePermission(workspaceId, Permission.MEMBER_VIEW);
        return memberRepo.findByWorkspaceIdOrderByJoinedAtAsc(workspaceId);
    }

    @Transactional
    public TeamMember inviteMember(String workspaceId, InviteMemberRequest req) {
        TeamMember actor = tenantSecurity.requirePermission(workspaceId, Permission.MEMBER_INVITE);
        if (req.role() == WorkspaceRole.OWNER) {
            tenantSecurity.requirePermission(workspaceId, Permission.MEMBER_MANAGE_ROLES);
        }

        String normalizedEmail = req.email().trim().toLowerCase(Locale.ROOT);
        if (memberRepo.findByWorkspaceIdAndEmailIgnoreCase(workspaceId, normalizedEmail).isPresent()) {
            throw new ConflictException("A member with email " + normalizedEmail + " already exists in this workspace.");
        }

        UserAccount existingUser = userRepo.findByEmailIgnoreCase(normalizedEmail).orElse(null);

        TeamMember member = new TeamMember();
        member.setId(IdGenerator.nextId("mem"));
        member.setWorkspaceId(workspaceId);
        member.setUserId(existingUser != null ? existingUser.getId() : null);
        member.setName(req.name().trim());
        member.setEmail(normalizedEmail);
        member.setAvatarInitials(IdGenerator.computeInitials(req.name()));
        member.setJobTitle(req.jobTitle().trim());
        member.setDepartment(req.department().trim());
        member.setRole(req.role());
        member.setStatus(existingUser != null ? MemberStatus.ACTIVE : MemberStatus.INVITED);
        member.setCapacityHoursPerWeek(req.capacityHoursPerWeek() != null ? req.capacityHoursPerWeek() : 40);
        member.setJoinedAt(LocalDate.now().toString());

        TeamMember saved = memberRepo.save(member);
        activityService.log(
                workspaceId,
                ActivityEntityType.MEMBER,
                saved.getId(),
                saved.getName(),
                "was invited to workspace",
                actor.getId(),
                actor.getName(),
                "Role " + saved.getRole() + " • " + saved.getDepartment()
        );
        return saved;
    }

    @Transactional
    public TeamMember updateMember(String workspaceId, String memberId, UpdateMemberRequest req) {
        TeamMember actor = tenantSecurity.requirePermission(workspaceId, Permission.MEMBER_EDIT);
        TeamMember member = memberRepo.findById(memberId)
                .filter(m -> m.getWorkspaceId().equals(workspaceId))
                .orElseThrow(() -> new ResourceNotFoundException("Team member not found in workspace."));

        WorkspaceRole previousRole = member.getRole();
        boolean roleChanged = req.role() != null && req.role() != previousRole;
        if (roleChanged) {
            tenantSecurity.requirePermission(workspaceId, Permission.MEMBER_MANAGE_ROLES);
            member.setRole(req.role());
        }

        if (req.name() != null && !req.name().isBlank()) {
            member.setName(req.name().trim());
            member.setAvatarInitials(IdGenerator.computeInitials(req.name()));
        }
        if (req.jobTitle() != null && !req.jobTitle().isBlank()) {
            member.setJobTitle(req.jobTitle().trim());
        }
        if (req.department() != null && !req.department().isBlank()) {
            member.setDepartment(req.department().trim());
        }
        if (req.status() != null) {
            member.setStatus(req.status());
        }
        if (req.capacityHoursPerWeek() != null) {
            member.setCapacityHoursPerWeek(req.capacityHoursPerWeek());
        }

        TeamMember saved = memberRepo.save(member);
        activityService.log(
                workspaceId,
                ActivityEntityType.MEMBER,
                saved.getId(),
                saved.getName(),
                roleChanged ? "role changed to " + saved.getRole() : "updated member profile",
                actor.getId(),
                actor.getName(),
                saved.getJobTitle() + " (" + saved.getDepartment() + ")"
        );
        return saved;
    }

    @Transactional
    public void removeMember(String workspaceId, String memberId) {
        TeamMember actor = tenantSecurity.requirePermission(workspaceId, Permission.MEMBER_REMOVE);
        TeamMember target = memberRepo.findById(memberId)
                .filter(m -> m.getWorkspaceId().equals(workspaceId))
                .orElseThrow(() -> new ResourceNotFoundException("Team member not found in workspace."));

        if (target.getId().equals(actor.getId())) {
            throw new BadRequestException("You cannot remove yourself from the workspace.");
        }

        List<Task> tasks = taskRepo.findByWorkspaceIdOrderByOrderAscCreatedAtDesc(workspaceId);
        for (Task t : tasks) {
            if (memberId.equals(t.getAssigneeId())) {
                t.setAssigneeId(null);
                taskRepo.save(t);
            }
        }

        List<Project> projects = projectRepo.findByWorkspaceIdOrderByCreatedAtDesc(workspaceId);
        for (Project p : projects) {
            if (p.getMemberIds().contains(memberId)) {
                p.setMemberIds(p.getMemberIds().stream().filter(id -> !id.equals(memberId)).toList());
                projectRepo.save(p);
            }
        }

        memberRepo.delete(target);
        activityService.log(
                workspaceId,
                ActivityEntityType.MEMBER,
                memberId,
                target.getName(),
                "removed from workspace",
                actor.getId(),
                actor.getName(),
                "Unassigned from active tasks"
        );
    }
}
