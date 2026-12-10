package com.workspace.saas.security;

import com.workspace.saas.domain.entity.TeamMember;
import com.workspace.saas.domain.entity.UserAccount;
import com.workspace.saas.domain.enums.MemberStatus;
import com.workspace.saas.domain.enums.Permission;
import com.workspace.saas.exception.ForbiddenException;
import com.workspace.saas.exception.ResourceNotFoundException;
import com.workspace.saas.exception.BadRequestException;
import com.workspace.saas.repository.TeamMemberRepository;
import com.workspace.saas.repository.UserAccountRepository;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

@Service
public class TenantSecurityService {

    private final TeamMemberRepository memberRepo;
    private final UserAccountRepository userRepo;

    public TenantSecurityService(TeamMemberRepository memberRepo, UserAccountRepository userRepo) {
        this.memberRepo = memberRepo;
        this.userRepo = userRepo;
    }

    public UserPrincipal requireCurrentUserPrincipal() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !(auth.getPrincipal() instanceof UserPrincipal principal)) {
            throw new ForbiddenException("Authentication required.");
        }
        return principal;
    }

    public UserAccount requireCurrentUser() {
        UserPrincipal principal = requireCurrentUserPrincipal();
        return userRepo.findById(principal.getUserId())
                .orElseThrow(() -> new ResourceNotFoundException("User account not found."));
    }

    public TeamMember requireWorkspaceMember(String workspaceId) {
        if (workspaceId == null || workspaceId.isBlank()) {
            throw new BadRequestException("X-Workspace-Id header is required.");
        }
        String userId = requireCurrentUserPrincipal().getUserId();
        TeamMember member = memberRepo.findByWorkspaceIdAndUserId(workspaceId, userId)
                .orElseThrow(() -> new ForbiddenException(
                        "You do not have access to workspace " + workspaceId + "."));
        if (member.getStatus() == MemberStatus.INACTIVE) {
            throw new ForbiddenException("Your membership in this workspace is inactive.");
        }
        return member;
    }

    public TeamMember requirePermission(String workspaceId, Permission permission) {
        TeamMember member = requireWorkspaceMember(workspaceId);
        if (!RolePermissionRegistry.hasPermission(member.getRole(), permission)) {
            throw new ForbiddenException(
                    "Missing permission '" + permission.getCode() + "' for role " + member.getRole() + ".");
        }
        return member;
    }
}
