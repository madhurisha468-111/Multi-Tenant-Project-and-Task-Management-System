import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, Sparkles, Trash2 } from "lucide-react";
import { toast } from "sonner";
import type { z } from "zod";
import { ModalDialog } from "../../../components/ui/dialog";
import { Button } from "../../../components/ui/button";
import { taskSchema } from "../../../lib/validationSchemas";
import { useAppDataStore } from "../../../stores/appDataStore";
import { useWorkspaceData } from "../../../hooks/useWorkspaceData";
import { usePermissions } from "../../permissions/hooks/usePermissions";
import { aiMockService } from "../../../services/aiMockService";
import { getRelativeIsoDate } from "../../../lib/formatters";
import type { Subtask, Task, TaskStatus } from "../../../types/domain.types";

type TaskFormValues = z.infer<typeof taskSchema>;

interface TaskFormModalProps {
  open: boolean;
  onClose: () => void;
  editingTask?: Task | null;
  defaultProjectId?: string;
  defaultStatus?: TaskStatus;
}

function TaskFormContent({
  onClose,
  editingTask,
  defaultProjectId,
  defaultStatus = "TODO",
}: Omit<TaskFormModalProps, "open">) {
  const { workspaceId, projects, members, currentMember, user } =
    useWorkspaceData();
  const { hasPermission } = usePermissions();
  const canAssign = hasPermission("task:assign");

  const createTask = useAppDataStore((s) => s.createTask);
  const updateTask = useAppDataStore((s) => s.updateTask);

  const [subtasks, setSubtasks] = useState<Subtask[]>(
    () => editingTask?.subtasks ?? []
  );
  const [newSubtaskTitle, setNewSubtaskTitle] = useState("");

  const [defaultDates] = useState(() => ({
    today: getRelativeIsoDate(0),
    nextWeek: getRelativeIsoDate(7),
  }));

  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors },
  } = useForm<TaskFormValues>({
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    resolver: zodResolver(taskSchema) as any,
    defaultValues: editingTask
      ? {
          projectId: editingTask.projectId,
          title: editingTask.title,
          description: editingTask.description,
          status: editingTask.status,
          priority: editingTask.priority,
          assigneeId: editingTask.assigneeId ?? "",
          startDate: editingTask.startDate,
          dueDate: editingTask.dueDate,
          estimatedHours: editingTask.estimatedHours,
          labelsText: editingTask.labels.join(", "),
        }
      : {
          projectId: defaultProjectId || projects[0]?.id || "",
          title: "",
          description: "",
          status: defaultStatus,
          priority: "MEDIUM",
          assigneeId: currentMember?.id ?? "",
          startDate: defaultDates.today,
          dueDate: defaultDates.nextWeek,
          estimatedHours: 4,
          labelsText: "",
        },
  });

  const handleAddSubtask = () => {
    if (!newSubtaskTitle.trim()) return;
    setSubtasks((prev) => [
      ...prev,
      {
        id: `sub-${crypto.randomUUID().slice(0, 8)}`,
        title: newSubtaskTitle.trim(),
        completed: false,
      },
    ]);
    setNewSubtaskTitle("");
  };

  const handleAiBreakdown = () => {
    const title = getValues("title");
    const generated = aiMockService.generateTaskBreakdown(
      title || "Task implementation"
    );
    setSubtasks((prev) => [
      ...prev,
      ...generated.map((g) => ({
        id: `sub-${crypto.randomUUID().slice(0, 8)}`,
        title: g.title,
        completed: false,
      })),
    ]);
    toast.info("Added simulated AI subtask breakdown.");
  };

  const onSubmit = (values: TaskFormValues) => {
    const labels = (values.labelsText || "")
      .split(",")
      .map((l) => l.trim())
      .filter(Boolean);

    const actorName = user?.name || "User";
    const actorId = currentMember?.id || user?.id || "system";
    const resolvedAssignee = canAssign
      ? values.assigneeId || null
      : editingTask
      ? editingTask.assigneeId
      : currentMember?.id ?? null;

    if (editingTask) {
      updateTask(
        editingTask.id,
        {
          projectId: values.projectId,
          title: values.title,
          description: values.description,
          status: values.status,
          priority: values.priority,
          assigneeId: resolvedAssignee,
          startDate: values.startDate,
          dueDate: values.dueDate,
          estimatedHours: Number(values.estimatedHours),
          labels,
          subtasks,
        },
        actorName,
        actorId
      );
      toast.success(`Updated task "${values.title}".`);
    } else {
      createTask(
        {
          workspaceId,
          projectId: values.projectId,
          title: values.title,
          description: values.description,
          status: values.status,
          priority: values.priority,
          assigneeId: resolvedAssignee,
          reporterId: actorId,
          startDate: values.startDate,
          dueDate: values.dueDate,
          estimatedHours: Number(values.estimatedHours),
          labels,
          subtasks,
        },
        actorName,
        actorId,
        user?.id
      );
      toast.success(`Created task "${values.title}".`);
    }

    onClose();
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Project
          </label>
          <select
            className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:border-blue-500"
            {...register("projectId")}
          >
            {projects.length === 0 ? (
              <option value="">No projects available</option>
            ) : (
              projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.key} — {p.name}
                </option>
              ))
            )}
          </select>
          {errors.projectId && (
            <p className="mt-1 text-xs text-rose-600">
              {errors.projectId.message}
            </p>
          )}
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Assignee {!canAssign && "(Restricted to Admin/Owner)"}
          </label>
          <select
            disabled={!canAssign}
            className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:border-blue-500 disabled:opacity-60"
            {...register("assigneeId")}
          >
            <option value="">Unassigned</option>
            {members.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name} ({m.role})
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          Task Title
        </label>
        <input
          placeholder="Implement OAuth2 token refresh interceptor"
          className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:border-blue-500"
          {...register("title")}
        />
        {errors.title && (
          <p className="mt-1 text-xs text-rose-600">{errors.title.message}</p>
        )}
      </div>

      <div>
        <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          Description
        </label>
        <textarea
          rows={3}
          placeholder="Acceptance criteria, edge cases, and implementation notes..."
          className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:border-blue-500"
          {...register("description")}
        />
        {errors.description && (
          <p className="mt-1 text-xs text-rose-600">
            {errors.description.message}
          </p>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Status
          </label>
          <select
            className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:border-blue-500"
            {...register("status")}
          >
            <option value="TODO">To Do</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="IN_REVIEW">In Review</option>
            <option value="COMPLETED">Completed</option>
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Priority
          </label>
          <select
            className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:border-blue-500"
            {...register("priority")}
          >
            <option value="LOW">Low</option>
            <option value="MEDIUM">Medium</option>
            <option value="HIGH">High</option>
            <option value="CRITICAL">Critical</option>
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Estimated Hours
          </label>
          <input
            type="number"
            step="0.5"
            className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:border-blue-500"
            {...register("estimatedHours")}
          />
          {errors.estimatedHours && (
            <p className="mt-1 text-xs text-rose-600">
              {errors.estimatedHours.message}
            </p>
          )}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Start Date
          </label>
          <input
            type="date"
            className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:border-blue-500"
            {...register("startDate")}
          />
          {errors.startDate && (
            <p className="mt-1 text-xs text-rose-600">
              {errors.startDate.message}
            </p>
          )}
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Due Date
          </label>
          <input
            type="date"
            className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:border-blue-500"
            {...register("dueDate")}
          />
          {errors.dueDate && (
            <p className="mt-1 text-xs text-rose-600">
              {errors.dueDate.message}
            </p>
          )}
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Labels (comma-separated)
          </label>
          <input
            placeholder="Frontend, Security"
            className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:border-blue-500"
            {...register("labelsText")}
          />
        </div>
      </div>

      {/* Subtasks Builder */}
      <div className="rounded-xl border border-border bg-muted/20 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Subtasks ({subtasks.length})
          </label>
          <button
            type="button"
            onClick={handleAiBreakdown}
            className="inline-flex items-center gap-1 rounded-md bg-violet-50 px-2.5 py-1 text-xs font-medium text-violet-700 hover:bg-violet-100 dark:bg-violet-950/50 dark:text-violet-300"
          >
            <Sparkles size={13} />
            Mock AI Breakdown
          </button>
        </div>

        <div className="mt-3 flex gap-2">
          <input
            value={newSubtaskTitle}
            onChange={(e) => setNewSubtaskTitle(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleAddSubtask();
              }
            }}
            placeholder="Add subtask step..."
            className="flex-1 rounded-lg border border-input bg-background px-3 py-1.5 text-sm outline-none focus:border-blue-500"
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleAddSubtask}
          >
            <Plus size={14} /> Add
          </Button>
        </div>

        {subtasks.length > 0 && (
          <ul className="mt-3 space-y-1.5">
            {subtasks.map((sub) => (
              <li
                key={sub.id}
                className="flex items-center justify-between gap-2 rounded-lg border border-border bg-background px-3 py-1.5 text-sm"
              >
                <label className="flex cursor-pointer items-center gap-2">
                  <input
                    type="checkbox"
                    checked={sub.completed}
                    onChange={() =>
                      setSubtasks((prev) =>
                        prev.map((item) =>
                          item.id === sub.id
                            ? { ...item, completed: !item.completed }
                            : item
                        )
                      )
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

                <button
                  type="button"
                  onClick={() =>
                    setSubtasks((prev) =>
                      prev.filter((item) => item.id !== sub.id)
                    )
                  }
                  className="text-muted-foreground hover:text-rose-600"
                >
                  <Trash2 size={14} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="flex items-center justify-end gap-2.5 border-t border-border pt-4">
        <Button type="button" variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" disabled={projects.length === 0}>
          {editingTask ? "Save Changes" : "Create Task"}
        </Button>
      </div>
    </form>
  );
}

export function TaskFormModal({
  open,
  onClose,
  editingTask,
  defaultProjectId,
  defaultStatus = "TODO",
}: TaskFormModalProps) {
  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title={editingTask ? `Edit ${editingTask.code}` : "Create New Task"}
      description="Define scope, assignee, timeline, labels, and subtasks."
      size="lg"
    >
      {open && (
        <TaskFormContent
          key={`${editingTask?.id ?? "new"}-${defaultStatus}-${defaultProjectId ?? "any"}`}
          onClose={onClose}
          editingTask={editingTask}
          defaultProjectId={defaultProjectId}
          defaultStatus={defaultStatus}
        />
      )}
    </ModalDialog>
  );
}
