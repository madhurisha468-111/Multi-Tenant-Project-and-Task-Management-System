import type { ReactNode } from "react";
import { usePermissions } from "../hooks/usePermissions";
import type { Permission } from "../types/permission.types";

interface Props {
  permission: Permission;
  children: ReactNode;
  fallback?: ReactNode;
}

function PermissionGate({
  permission,
  children,
  fallback = null,
}: Props) {
  const { hasPermission } = usePermissions();

  if (!hasPermission(permission)) {
    return <>{fallback}</>;
  }

  return <>{children}</>;
}

export default PermissionGate;