package com.workspace.saas.security;

import com.workspace.saas.domain.enums.Permission;
import com.workspace.saas.domain.enums.WorkspaceRole;
import java.util.EnumMap;
import java.util.EnumSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

public final class RolePermissionRegistry {

    private static final Map<WorkspaceRole, Set<Permission>> ROLE_PERMISSIONS = new EnumMap<>(WorkspaceRole.class);

    static {
        ROLE_PERMISSIONS.put(WorkspaceRole.OWNER, EnumSet.allOf(Permission.class));

        ROLE_PERMISSIONS.put(WorkspaceRole.ADMIN, EnumSet.of(
                Permission.WORKSPACE_VIEW,
                Permission.MEMBER_VIEW,
                Permission.MEMBER_INVITE,
                Permission.MEMBER_EDIT,
                Permission.MEMBER_REMOVE,
                Permission.PROJECT_VIEW,
                Permission.PROJECT_CREATE,
                Permission.PROJECT_UPDATE,
                Permission.PROJECT_DELETE,
                Permission.TASK_VIEW,
                Permission.TASK_CREATE,
                Permission.TASK_UPDATE,
                Permission.TASK_DELETE,
                Permission.TASK_ASSIGN,
                Permission.REPORT_VIEW,
                Permission.REPORT_EXPORT,
                Permission.AI_USE,
                Permission.BILLING_VIEW,
                Permission.SETTINGS_VIEW,
                Permission.SETTINGS_MANAGE
        ));

        ROLE_PERMISSIONS.put(WorkspaceRole.MEMBER, EnumSet.of(
                Permission.WORKSPACE_VIEW,
                Permission.MEMBER_VIEW,
                Permission.PROJECT_VIEW,
                Permission.TASK_VIEW,
                Permission.TASK_CREATE,
                Permission.TASK_UPDATE,
                Permission.AI_USE,
                Permission.SETTINGS_VIEW
        ));
    }

    private RolePermissionRegistry() {}

    public static boolean hasPermission(WorkspaceRole role, Permission permission) {
        return role != null && ROLE_PERMISSIONS.getOrDefault(role, Set.of()).contains(permission);
    }

    public static List<String> getPermissionCodes(WorkspaceRole role) {
        return ROLE_PERMISSIONS.getOrDefault(role, Set.of())
                .stream()
                .map(Permission::getCode)
                .toList();
    }
}
