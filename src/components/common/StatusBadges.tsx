import { Badge, type BadgeVariant } from "../ui/badge";
import type { WorkspaceRole } from "../../features/tenants/types/tenant.types";
import type {
  PriorityLevel,
  ProjectStatus,
  TaskStatus,
} from "../../types/domain.types";

const projectStatusMap: Record<ProjectStatus, { label: string; variant: BadgeVariant }> = {
  PLANNING: { label: "Planning", variant: "purple" },
  ACTIVE: { label: "Active", variant: "info" },
  ON_HOLD: { label: "On Hold", variant: "warning" },
  COMPLETED: { label: "Completed", variant: "success" },
  ARCHIVED: { label: "Archived", variant: "secondary" },
};

const taskStatusMap: Record<TaskStatus, { label: string; variant: BadgeVariant }> = {
  TODO: { label: "To Do", variant: "secondary" },
  IN_PROGRESS: { label: "In Progress", variant: "info" },
  IN_REVIEW: { label: "In Review", variant: "warning" },
  COMPLETED: { label: "Completed", variant: "success" },
};

const priorityMap: Record<PriorityLevel, { label: string; variant: BadgeVariant }> = {
  LOW: { label: "Low", variant: "secondary" },
  MEDIUM: { label: "Medium", variant: "info" },
  HIGH: { label: "High", variant: "warning" },
  CRITICAL: { label: "Critical", variant: "danger" },
};

const roleMap: Record<WorkspaceRole, { label: string; variant: BadgeVariant }> = {
  OWNER: { label: "Owner", variant: "purple" },
  ADMIN: { label: "Admin", variant: "info" },
  MEMBER: { label: "Member", variant: "secondary" },
};

export function ProjectStatusBadge({ status }: { status: ProjectStatus }) {
  const cfg = projectStatusMap[status];
  return <Badge variant={cfg.variant}>{cfg.label}</Badge>;
}

export function TaskStatusBadge({ status }: { status: TaskStatus }) {
  const cfg = taskStatusMap[status];
  return <Badge variant={cfg.variant}>{cfg.label}</Badge>;
}

export function PriorityBadge({ priority }: { priority: PriorityLevel }) {
  const cfg = priorityMap[priority];
  return <Badge variant={cfg.variant}>{cfg.label}</Badge>;
}

export function RoleBadge({ role }: { role: WorkspaceRole }) {
  const cfg = roleMap[role];
  return <Badge variant={cfg.variant}>{cfg.label}</Badge>;
}

