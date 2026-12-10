package com.workspace.saas.dto;

import com.workspace.saas.domain.enums.BillingCycle;
import com.workspace.saas.domain.enums.SubscriptionPlanId;
import com.workspace.saas.domain.enums.WorkspaceRole;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.List;

public final class WorkspaceDtos {

    private WorkspaceDtos() {}

    public record WorkspaceDto(
            String id,
            String name,
            String slug,
            String description,
            String industry,
            String timezone,
            String createdAt,
            String ownerId,
            WorkspaceRole role,
            SubscriptionPlanId plan,
            BillingCycle billingCycle,
            boolean autoRenew,
            String billingEmail
    ) {}

    public record CreateWorkspaceRequest(
            @NotBlank @Size(min = 2, max = 120) String name,
            String description,
            String industry,
            String timezone
    ) {}

    public record UpdateWorkspaceRequest(
            @NotBlank @Size(min = 2, max = 120) String name,
            String slug,
            String description,
            String industry,
            String timezone,
            String billingEmail
    ) {}

    public record WorkspacePermissionsDto(
            String workspaceId,
            WorkspaceRole role,
            List<String> permissions
    ) {}
}
