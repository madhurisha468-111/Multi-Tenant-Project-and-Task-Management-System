import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import type { LegacyColumnDef } from "@tanstack/react-table/legacy";
import {
  CheckSquare,
  Edit3,
  Kanban,
  List,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import PermissionGate from "../features/permissions/components/PermissionGate";
import { usePermissions } from "../features/permissions/hooks/usePermissions";
import { useWorkspaceData } from "../hooks/useWorkspaceData";
import { useAppDataStore } from "../stores/appDataStore";
import { formatDate, isTaskOverdue } from "../lib/formatters";
import { Button } from "../components/ui/button";
import {
  PriorityBadge,
  TaskStatusBadge,
} from "../components/common/StatusBadges";
import { DataTable } from "../components/common/DataTable";
import { EmptyState } from "../components/common/EmptyState";
import { ConfirmDialog } from "../components/common/ConfirmDialog";
import { KanbanBoard } from "../features/tasks/components/KanbanBoard";
import { TaskFormModal } from "../features/tasks/components/TaskFormModal";
import { TaskDetailModal } from "../features/tasks/components/TaskDetailModal";
import type { PriorityLevel, Task, TaskStatus } from "../types/domain.types";

interface TaskTableRow extends Task {
  projectName: string;
  assigneeName: string;
}

function Tasks() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { projects, tasks, members, currentMember, user } = useWorkspaceData();
  const { hasPermission } = usePermissions();
  const deleteTask = useAppDataStore((s) => s.deleteTask);

  const [viewMode, setViewMode] = useState<"kanban" | "list">("kanban");
  const [search, setSearch] = useState("");
  const [projectFilter, setProjectFilter] = useState("ALL");
  const [priorityFilter, setPriorityFilter] = useState<"ALL" | PriorityLevel>("ALL");
  const [assigneeFilter, setAssigneeFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState<"ALL" | TaskStatus>("ALL");
  const [myTasksOnly, setMyTasksOnly] = useState(false);

  const [formOpen, setFormOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [defaultStatus, setDefaultStatus] = useState<TaskStatus>("TODO");
  const [defaultProjectId, setDefaultProjectId] = useState<string | undefined>(
    undefined
  );

  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [deletingTask, setDeletingTask] = useState<Task | null>(null);

  const urlTaskId = searchParams.get("taskId");
  const urlIsNew = searchParams.get("new") === "1" && hasPermission("task:create");
  const urlProjectId = searchParams.get("projectId") ?? undefined;

  const effectiveFormOpen = formOpen || urlIsNew;
  const effectiveSelectedTaskId = selectedTaskId ?? urlTaskId;
  const effectiveDefaultProjectId = defaultProjectId ?? urlProjectId;

  const filteredTasks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tasks.filter((t) => {
      if (projectFilter !== "ALL" && t.projectId !== projectFilter) return false;
      if (priorityFilter !== "ALL" && t.priority !== priorityFilter)
        return false;
      if (assigneeFilter !== "ALL") {
        if (assigneeFilter === "UNASSIGNED" && t.assigneeId !== null)
          return false;
        if (assigneeFilter !== "UNASSIGNED" && t.assigneeId !== assigneeFilter)
          return false;
      }
      if (viewMode === "list" && statusFilter !== "ALL" && t.status !== statusFilter)
        return false;
      if (myTasksOnly && currentMember && t.assigneeId !== currentMember.id)
        return false;
      if (
        q &&
        !t.title.toLowerCase().includes(q) &&
        !t.code.toLowerCase().includes(q) &&
        !t.labels.some((l) => l.toLowerCase().includes(q))
      ) {
        return false;
      }
      return true;
    });
  }, [
    tasks,
    search,
    projectFilter,
    priorityFilter,
    assigneeFilter,
    statusFilter,
    viewMode,
    myTasksOnly,
    currentMember,
  ]);

  const tableRows: TaskTableRow[] = useMemo(
    () =>
      filteredTasks.map((t) => ({
        ...t,
        projectName:
          projects.find((p) => p.id === t.projectId)?.name ?? "Unknown",
        assigneeName:
          members.find((m) => m.id === t.assigneeId)?.name ?? "Unassigned",
      })),
    [filteredTasks, projects, members]
  );

  const selectedTask = useMemo(
    () => tasks.find((t) => t.id === effectiveSelectedTaskId) ?? null,
    [tasks, effectiveSelectedTaskId]
  );

  const columns: LegacyColumnDef<TaskTableRow, unknown>[] = useMemo(
    () => [
      {
        accessorKey: "code",
        header: "Key",
        cell: ({ row }) => (
          <span className="font-mono text-xs font-semibold text-blue-600">
            {row.original.code}
          </span>
        ),
      },
      {
        accessorKey: "title",
        header: "Task",
        cell: ({ row }) => (
          <div>
            <p className="font-medium text-foreground">{row.original.title}</p>
            <p className="text-xs text-muted-foreground">
              {row.original.projectName}
            </p>
          </div>
        ),
      },
      {
        accessorKey: "status",
        header: "Status",
        cell: ({ row }) => <TaskStatusBadge status={row.original.status} />,
      },
      {
        accessorKey: "priority",
        header: "Priority",
        cell: ({ row }) => <PriorityBadge priority={row.original.priority} />,
      },
      {
        accessorKey: "assigneeName",
        header: "Assignee",
      },
      {
        accessorKey: "dueDate",
        header: "Due Date",
        cell: ({ row }) => {
          const overdue = isTaskOverdue(row.original);
          return (
            <span
              className={`text-xs ${
                overdue ? "font-semibold text-rose-600" : "text-muted-foreground"
              }`}
            >
              {formatDate(row.original.dueDate)}
              {overdue ? " (Overdue)" : ""}
            </span>
          );
        },
      },
      {
        id: "actions",
        header: "Actions",
        enableSorting: false,
        cell: ({ row }) => (
          <div
            className="flex items-center gap-1"
            onClick={(e) => e.stopPropagation()}
          >
            <PermissionGate permission="task:update">
              <button
                type="button"
                onClick={() => {
                  setEditingTask(row.original);
                  setFormOpen(true);
                }}
                title="Edit task"
                className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-blue-600"
              >
                <Edit3 size={14} />
              </button>
            </PermissionGate>
            <PermissionGate permission="task:delete">
              <button
                type="button"
                onClick={() => setDeletingTask(row.original)}
                title="Delete task"
                className="rounded-md p-1.5 text-muted-foreground hover:bg-rose-50 hover:text-rose-600"
              >
                <Trash2 size={14} />
              </button>
            </PermissionGate>
          </div>
        ),
      },
    ],
    []
  );

  const handleDeleteConfirm = () => {
    if (!deletingTask) return;
    deleteTask(
      deletingTask.id,
      user?.name || "User",
      currentMember?.id || user?.id || "system"
    );
    toast.success(`Deleted ${deletingTask.code}.`);
    setDeletingTask(null);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Tasks & Kanban Board
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Drag and drop tasks across workflow stages, manage subtasks, and
            collaborate.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="flex items-center rounded-lg border border-border bg-card p-0.5">
            <button
              type="button"
              onClick={() => setViewMode("kanban")}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                viewMode === "kanban"
                  ? "bg-blue-600 text-white"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Kanban size={14} />
              Kanban
            </button>
            <button
              type="button"
              onClick={() => setViewMode("list")}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                viewMode === "list"
                  ? "bg-blue-600 text-white"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <List size={14} />
              List
            </button>
          </div>

          <PermissionGate permission="task:create">
            <Button
              onClick={() => {
                setEditingTask(null);
                setDefaultStatus("TODO");
                setDefaultProjectId(undefined);
                setFormOpen(true);
              }}
            >
              <Plus size={16} />
              Create Task
            </Button>
          </PermissionGate>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-card p-3.5">
        <div className="flex min-w-48 flex-1 items-center gap-2 rounded-lg border border-input bg-background px-3 py-1.5">
          <Search size={15} className="text-muted-foreground" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by code, title, or label..."
            className="w-full bg-transparent text-sm outline-none"
          />
        </div>

        <select
          aria-label="Filter by project"
          value={projectFilter}
          onChange={(e) => setProjectFilter(e.target.value)}
          className="rounded-lg border border-input bg-background px-3 py-1.5 text-sm outline-none"
        >
          <option value="ALL">All Projects</option>
          {projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.key} — {p.name}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by priority"
          value={priorityFilter}
          onChange={(e) =>
            setPriorityFilter(e.target.value as "ALL" | PriorityLevel)
          }
          className="rounded-lg border border-input bg-background px-3 py-1.5 text-sm outline-none"
        >
          <option value="ALL">All Priorities</option>
          <option value="LOW">Low</option>
          <option value="MEDIUM">Medium</option>
          <option value="HIGH">High</option>
          <option value="CRITICAL">Critical</option>
        </select>

        <select
          aria-label="Filter by assignee"
          value={assigneeFilter}
          onChange={(e) => setAssigneeFilter(e.target.value)}
          className="rounded-lg border border-input bg-background px-3 py-1.5 text-sm outline-none"
        >
          <option value="ALL">All Assignees</option>
          <option value="UNASSIGNED">Unassigned</option>
          {members.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
            </option>
          ))}
        </select>

        {viewMode === "list" && (
          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as "ALL" | TaskStatus)
            }
            className="rounded-lg border border-input bg-background px-3 py-1.5 text-sm outline-none"
          >
            <option value="ALL">All Statuses</option>
            <option value="TODO">To Do</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="IN_REVIEW">In Review</option>
            <option value="COMPLETED">Completed</option>
          </select>
        )}

        <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-input px-3 py-1.5 text-xs font-medium">
          <input
            type="checkbox"
            checked={myTasksOnly}
            onChange={(e) => setMyTasksOnly(e.target.checked)}
            className="h-3.5 w-3.5 rounded border-slate-300 text-blue-600"
          />
          My tasks
        </label>

        {(search ||
          projectFilter !== "ALL" ||
          priorityFilter !== "ALL" ||
          assigneeFilter !== "ALL" ||
          statusFilter !== "ALL" ||
          myTasksOnly) && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              setSearch("");
              setProjectFilter("ALL");
              setPriorityFilter("ALL");
              setAssigneeFilter("ALL");
              setStatusFilter("ALL");
              setMyTasksOnly(false);
            }}
          >
            Reset
          </Button>
        )}
      </div>

      {/* Main Content */}
      {projects.length === 0 ? (
        <EmptyState
          icon={CheckSquare}
          title="Create a project first"
          description="Tasks live inside projects. Once you have a project, you can organize tasks on the Kanban board."
        />
      ) : viewMode === "kanban" ? (
        <KanbanBoard
          tasks={filteredTasks}
          onCreateInColumn={(status) => {
            setEditingTask(null);
            setDefaultStatus(status);
            setFormOpen(true);
          }}
          onOpenTask={(task) => setSelectedTaskId(task.id)}
          onEditTask={(task) => {
            setEditingTask(task);
            setFormOpen(true);
          }}
          onDeleteTask={(task) => setDeletingTask(task)}
        />
      ) : (
        <DataTable
          data={tableRows}
          columns={columns}
          pageSize={10}
          emptyMessage="No tasks match your current filters."
          onRowClick={(row) => setSelectedTaskId(row.id)}
        />
      )}

      <TaskFormModal
        open={effectiveFormOpen}
        onClose={() => {
          setFormOpen(false);
          setEditingTask(null);
          setDefaultProjectId(undefined);
          if (searchParams.has("new") || searchParams.has("projectId")) {
            setSearchParams({}, { replace: true });
          }
        }}
        editingTask={editingTask}
        defaultProjectId={effectiveDefaultProjectId}
        defaultStatus={defaultStatus}
      />

      <TaskDetailModal
        task={selectedTask}
        onClose={() => {
          setSelectedTaskId(null);
          if (searchParams.has("taskId")) {
            setSearchParams({}, { replace: true });
          }
        }}
        onEdit={(task) => {
          setEditingTask(task);
          setFormOpen(true);
        }}
        onRequestDelete={(task) => setDeletingTask(task)}
      />

      <ConfirmDialog
        open={Boolean(deletingTask)}
        onClose={() => setDeletingTask(null)}
        onConfirm={handleDeleteConfirm}
        title="Delete Task"
        description={`Are you sure you want to delete "${deletingTask?.code}: ${deletingTask?.title}"? All subtasks and task comments will be removed.`}
        confirmLabel="Delete Task"
      />
    </div>
  );
}

export default Tasks;
