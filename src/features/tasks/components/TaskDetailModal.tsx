import { useMemo, useState } from "react";
import {
  Activity,
  Calendar,
  CheckSquare,
  Clock,
  Edit3,
  MessageSquare,
  Plus,
  Send,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { ModalDialog } from "../../../components/ui/dialog";
import { Button } from "../../../components/ui/button";
import {
  PriorityBadge,
  TaskStatusBadge,
} from "../../../components/common/StatusBadges";
import PermissionGate from "../../permissions/components/PermissionGate";
import { usePermissions } from "../../permissions/hooks/usePermissions";
import { useWorkspaceData } from "../../../hooks/useWorkspaceData";
import { useAppDataStore } from "../../../stores/appDataStore";
import {
  formatDate,
  formatRelativeTime,
  isTaskOverdue,
} from "../../../lib/formatters";
import type { Task, TaskStatus } from "../../../types/domain.types";

interface TaskDetailModalProps {
  task: Task | null;
  onClose: () => void;
  onEdit: (task: Task) => void;
  onRequestDelete: (task: Task) => void;
}

export function TaskDetailModal({
  task,
  onClose,
  onEdit,
  onRequestDelete,
}: TaskDetailModalProps) {
  const {
    workspaceId,
    projects,
    members,
    comments,
    activities,
    currentMember,
    user,
  } = useWorkspaceData();
  const { hasPermission } = usePermissions();

  const updateTask = useAppDataStore((s) => s.updateTask);
  const toggleSubtask = useAppDataStore((s) => s.toggleSubtask);
  const addTaskComment = useAppDataStore((s) => s.addTaskComment);

  const [commentText, setCommentText] = useState("");
  const [newSubtask, setNewSubtask] = useState("");
  const [tab, setTab] = useState<"comments" | "history">("comments");

  const taskComments = useMemo(
    () => (task ? comments.filter((c) => c.taskId === task.id) : []),
    [comments, task]
  );

  const taskHistory = useMemo(
    () => (task ? activities.filter((a) => a.entityId === task.id) : []),
    [activities, task]
  );

  if (!task) return null;

  const project = projects.find((p) => p.id === task.projectId);
  const assignee = members.find((m) => m.id === task.assigneeId);
  const actorName = user?.name || "User";
  const actorId = currentMember?.id || user?.id || "system";
  const overdue = isTaskOverdue(task);

  const handleStatusChange = (newStatus: TaskStatus) => {
    updateTask(task.id, { status: newStatus }, actorName, actorId);
    toast.success(`Moved ${task.code} to ${newStatus.replace("_", " ")}`);
  };

  const handleAssigneeChange = (memberId: string) => {
    updateTask(
      task.id,
      { assigneeId: memberId || null },
      actorName,
      actorId
    );
    toast.success("Updated task assignee.");
  };

  const handleAddInlineSubtask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubtask.trim()) return;
    updateTask(
      task.id,
      {
        subtasks: [
          ...task.subtasks,
          {
            id: `sub-${crypto.randomUUID().slice(0, 8)}`,
            title: newSubtask.trim(),
            completed: false,
          },
        ],
      },
      actorName,
      actorId
    );
    setNewSubtask("");
    toast.success("Subtask added.");
  };

  const handlePostComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    addTaskComment({
      workspaceId,
      taskId: task.id,
      authorId: actorId,
      authorName: actorName,
      authorInitials: user?.avatarInitials || "US",
      content: commentText,
    });
    setCommentText("");
    toast.success("Comment posted.");
  };

  return (
    <ModalDialog
      open={Boolean(task)}
      onClose={onClose}
      title={`${task.code} — ${task.title}`}
      description={project ? `Project: ${project.name}` : undefined}
      size="xl"
    >
      <div className="space-y-6">
        {/* Top Action & Badge Row */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <TaskStatusBadge status={task.status} />
            <PriorityBadge priority={task.priority} />
            {overdue && (
              <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-semibold text-rose-700">
                Overdue
              </span>
            )}
            {task.labels.map((label) => (
              <span
                key={label}
                className="rounded-md bg-muted px-2 py-0.5 text-xs font-medium text-foreground"
              >
                {label}
              </span>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <PermissionGate permission="task:update">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  onClose();
                  onEdit(task);
                }}
              >
                <Edit3 size={14} /> Edit
              </Button>
            </PermissionGate>
            <PermissionGate permission="task:delete">
              <Button
                type="button"
                variant="destructive"
                size="sm"
                onClick={() => {
                  onClose();
                  onRequestDelete(task);
                }}
              >
                <Trash2 size={14} /> Delete
              </Button>
            </PermissionGate>
          </div>
        </div>

        {/* Metadata Grid */}
        <div className="grid gap-4 rounded-xl border border-border bg-muted/20 p-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              Status
            </label>
            <select
              disabled={!hasPermission("task:update")}
              value={task.status}
              onChange={(e) => handleStatusChange(e.target.value as TaskStatus)}
              className="mt-1 w-full rounded-lg border border-input bg-background px-2.5 py-1.5 text-sm outline-none"
            >
              <option value="TODO">To Do</option>
              <option value="IN_PROGRESS">In Progress</option>
              <option value="IN_REVIEW">In Review</option>
              <option value="COMPLETED">Completed</option>
            </select>
          </div>

          <div>
            <label className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              Assignee
            </label>
            <select
              disabled={!hasPermission("task:assign")}
              value={task.assigneeId ?? ""}
              onChange={(e) => handleAssigneeChange(e.target.value)}
              className="mt-1 w-full rounded-lg border border-input bg-background px-2.5 py-1.5 text-sm outline-none disabled:opacity-60"
            >
              <option value="">Unassigned</option>
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
            {!hasPermission("task:assign") && (
              <p className="mt-0.5 text-[10px] text-muted-foreground">
                Current: {assignee?.name ?? "Unassigned"}
              </p>
            )}
          </div>

          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              Schedule
            </p>
            <p className="mt-1.5 flex items-center gap-1.5 text-sm font-medium">
              <Calendar size={14} className="text-muted-foreground" />
              {formatDate(task.startDate)} → {formatDate(task.dueDate)}
            </p>
          </div>

          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              Estimate
            </p>
            <p className="mt-1.5 flex items-center gap-1.5 text-sm font-medium">
              <Clock size={14} className="text-muted-foreground" />
              {task.estimatedHours} hours
            </p>
          </div>
        </div>

        {/* Description */}
        <div>
          <h3 className="text-sm font-semibold text-foreground">Description</h3>
          <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">
            {task.description}
          </p>
        </div>

        {/* Subtasks */}
        <div className="rounded-xl border border-border p-4">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-sm font-semibold">
              <CheckSquare size={15} className="text-blue-600" />
              Subtasks ({task.subtasks.filter((s) => s.completed).length}/
              {task.subtasks.length})
            </h3>
          </div>

          <div className="mt-3 space-y-2">
            {task.subtasks.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                No subtasks defined yet.
              </p>
            ) : (
              task.subtasks.map((sub) => (
                <label
                  key={sub.id}
                  className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-border/70 px-3 py-2 text-sm hover:bg-muted/40"
                >
                  <input
                    type="checkbox"
                    disabled={!hasPermission("task:update")}
                    checked={sub.completed}
                    onChange={() =>
                      toggleSubtask(task.id, sub.id, actorName, actorId)
                    }
                    className="h-4 w-4 rounded border-slate-300 text-blue-600"
                  />
                  <span
                    className={
                      sub.completed ? "line-through text-muted-foreground" : ""
                    }
                  >
                    {sub.title}
                  </span>
                </label>
              ))
            )}
          </div>

          <PermissionGate permission="task:update">
            <form onSubmit={handleAddInlineSubtask} className="mt-3 flex gap-2">
              <input
                value={newSubtask}
                onChange={(e) => setNewSubtask(e.target.value)}
                placeholder="Add another subtask..."
                className="flex-1 rounded-lg border border-input bg-background px-3 py-1.5 text-sm outline-none focus:border-blue-500"
              />
              <Button type="submit" variant="outline" size="sm">
                <Plus size={14} /> Add
              </Button>
            </form>
          </PermissionGate>
        </div>

        {/* Comments & Activity History */}
        <div>
          <div className="flex gap-2 border-b border-border pb-2">
            <button
              type="button"
              onClick={() => setTab("comments")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium ${
                tab === "comments"
                  ? "bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300"
                  : "text-muted-foreground hover:bg-muted"
              }`}
            >
              <MessageSquare size={14} />
              Comments ({taskComments.length})
            </button>
            <button
              type="button"
              onClick={() => setTab("history")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium ${
                tab === "history"
                  ? "bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300"
                  : "text-muted-foreground hover:bg-muted"
              }`}
            >
              <Activity size={14} />
              Activity History ({taskHistory.length})
            </button>
          </div>

          {tab === "comments" ? (
            <div className="mt-4 space-y-4">
              <form onSubmit={handlePostComment} className="flex gap-2">
                <input
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder="Write a comment or @mention a teammate..."
                  className="flex-1 rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:border-blue-500"
                />
                <Button type="submit" size="sm">
                  <Send size={14} />
                  Post
                </Button>
              </form>

              {taskComments.length === 0 ? (
                <p className="py-4 text-center text-xs text-muted-foreground">
                  No comments yet. Start the conversation!
                </p>
              ) : (
                <div className="space-y-3">
                  {taskComments.map((c) => (
                    <div
                      key={c.id}
                      className="flex items-start gap-3 rounded-xl border border-border bg-muted/20 p-3.5"
                    >
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-100 text-xs font-bold text-blue-700">
                        {c.authorInitials}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-semibold">
                            {c.authorName}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {formatRelativeTime(c.createdAt)}
                          </span>
                        </div>
                        <p className="mt-1 text-sm text-foreground/90">
                          {c.content}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              {taskHistory.length === 0 ? (
                <p className="py-4 text-center text-xs text-muted-foreground">
                  No activity recorded yet.
                </p>
              ) : (
                taskHistory.map((act) => (
                  <div
                    key={act.id}
                    className="flex items-start gap-3 border-b border-border pb-2.5 last:border-0"
                  >
                    <div className="mt-1.5 h-2 w-2 rounded-full bg-blue-600" />
                    <div>
                      <p className="text-sm">
                        <strong>{act.actorName}</strong> {act.action}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {act.details} • {formatRelativeTime(act.createdAt)}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </ModalDialog>
  );
}

