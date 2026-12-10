import { useWorkspaceStore } from "../../../stores/workspaceStore";
import { rolePermissions } from "../config/rolePermissions";
import type { Permission } from "../types/permission.types";

export function usePermissions() {
  const activeWorkspace = useWorkspaceStore((state) => state.activeWorkspace);
  const role = activeWorkspace?.role ?? null;
  const permissions = role ? rolePermissions[role] : [];

  const hasPermission = (permission: Permission): boolean => {
    return permissions.includes(permission);
  };

  const hasAnyPermission = (required: Permission[]): boolean => {
    return required.some((perm) => permissions.includes(perm));
  };

  return {
    role,
    permissions,
    hasPermission,
    hasAnyPermission,
  };
}
