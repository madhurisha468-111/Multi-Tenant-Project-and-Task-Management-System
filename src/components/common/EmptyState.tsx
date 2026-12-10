import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { ShieldAlert } from "lucide-react";

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: ReactNode;
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-card/60 px-6 py-12 text-center">
      <div className="rounded-xl bg-muted p-3 text-muted-foreground">
        <Icon className="h-6 w-6" />
      </div>
      <h3 className="mt-4 text-base font-semibold text-foreground">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-muted-foreground">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

interface AccessDeniedStateProps {
  title?: string;
  message?: string;
  requiredRole?: string;
}

export function AccessDeniedState({
  title = "Access Restricted",
  message = "Your current workspace role does not have permission to view or modify this resource.",
  requiredRole,
}: AccessDeniedStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-amber-200 bg-amber-50/60 px-6 py-12 text-center dark:border-amber-900/60 dark:bg-amber-950/20">
      <div className="rounded-xl bg-amber-100 p-3 text-amber-700 dark:bg-amber-900/50 dark:text-amber-300">
        <ShieldAlert className="h-6 w-6" />
      </div>
      <h3 className="mt-4 text-base font-semibold text-foreground">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-muted-foreground">{message}</p>
      {requiredRole && (
        <p className="mt-3 text-xs font-medium text-amber-700 dark:text-amber-300">
          Required permission: {requiredRole}
        </p>
      )}
    </div>
  );
}

