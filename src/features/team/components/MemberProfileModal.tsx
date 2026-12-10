import { useNavigate } from "react-router-dom";
import { Briefcase, Calendar, CheckCircle2, Clock, Mail } from "lucide-react";
import { ModalDialog } from "../../../components/ui/dialog";
import {
  PriorityBadge,
  RoleBadge,
  TaskStatusBadge,
} from "../../../components/common/StatusBadges";
import { Badge } from "../../../components/ui/badge";
import { useWorkspaceData } from "../../../hooks/useWorkspaceData";
import { formatDate, isTaskOverdue } from "../../../lib/formatters";
import type { TeamMember } from "../../../types/domain.types";

interface MemberProfileModalProps {
  member: TeamMember | null;
  onClose: () => void;
}

export function MemberProfileModal({ member, onClose }: MemberProfileModalProps) {
  const navigate = useNavigate();
  const { tasks, projects } = useWorkspaceData();

  if (!member) return null;

  const memberTasks = tasks.filter((t) => t.assigneeId === member.id);
  const completedCount = memberTasks.filter(
    (t) => t.status === "COMPLETED"
  ).length;
  const openTasks = memberTasks.filter((t) => t.status !== "COMPLETED");
  const overdueCount = openTasks.filter((t) => isTaskOverdue(t)).length;
  const assignedHours = openTasks.reduce(
    (sum, t) => sum + (t.estimatedHours || 0),
    0
  );

  return (
    <ModalDialog
      open={Boolean(member)}
      onClose={onClose}
      title="Member Profile & Task Overview"
      size="lg"
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-muted/20 p-4">
          <div className="flex items-center gap-3.5">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-blue-600 text-lg font-bold text-white">
              {member.avatarInitials}
            </div>
            <div>
              <h3 className="text-lg font-bold text-foreground">{member.name}</h3>
              <p className="text-sm text-muted-foreground">{member.jobTitle}</p>
              <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1">
                  <Mail size={12} /> {member.email}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Briefcase size={12} /> {member.department}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Calendar size={12} /> Joined {formatDate(member.joinedAt)}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-col items-end gap-1.5">
            <RoleBadge role={member.role} />
            <Badge variant={member.status === "ACTIVE" ? "success" : "warning"}>
              {member.status}
            </Badge>
          </div>
        </div>

        {/* Workload Metrics */}
        <div className="grid gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-border p-3.5">
            <p className="text-xs text-muted-foreground">Total Tasks</p>
            <p className="mt-1 text-xl font-bold">{memberTasks.length}</p>
          </div>
          <div className="rounded-xl border border-border p-3.5">
            <p className="text-xs text-muted-foreground">Completed</p>
            <p className="mt-1 flex items-center gap-1.5 text-xl font-bold text-emerald-600">
              <CheckCircle2 size={16} />
              {completedCount}
            </p>
          </div>
          <div className="rounded-xl border border-border p-3.5">
            <p className="text-xs text-muted-foreground">Overdue</p>
            <p className="mt-1 text-xl font-bold text-rose-600">
              {overdueCount}
            </p>
          </div>
          <div className="rounded-xl border border-border p-3.5">
            <p className="text-xs text-muted-foreground">Allocated Load</p>
            <p className="mt-1 flex items-center gap-1 text-xl font-bold">
              <Clock size={15} className="text-blue-600" />
              {assignedHours}h / {member.capacityHoursPerWeek}h
            </p>
          </div>
        </div>

        {/* Assigned Tasks */}
        <div>
          <h4 className="mb-3 text-sm font-semibold text-foreground">
            Assigned Tasks ({memberTasks.length})
          </h4>
          {memberTasks.length === 0 ? (
            <p className="rounded-xl border border-dashed border-border py-8 text-center text-sm text-muted-foreground">
              No tasks currently assigned to {member.name}.
            </p>
          ) : (
            <div className="max-h-64 divide-y divide-border overflow-y-auto rounded-xl border border-border">
              {memberTasks.map((task) => {
                const proj = projects.find((p) => p.id === task.projectId);
                return (
                  <button
                    key={task.id}
                    type="button"
                    onClick={() => {
                      onClose();
                      navigate(`/tasks?taskId=${task.id}`);
                    }}
                    className="flex w-full flex-wrap items-center justify-between gap-2 px-4 py-3 text-left hover:bg-muted/40"
                  >
                    <div>
                      <p className="text-sm font-medium text-foreground">
                        <span className="mr-2 font-mono text-xs font-semibold text-blue-600">
                          {task.code}
                        </span>
                        {task.title}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {proj?.name} • Due {formatDate(task.dueDate)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <PriorityBadge priority={task.priority} />
                      <TaskStatusBadge status={task.status} />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </ModalDialog>
  );
}

