import { useMemo, useState } from "react";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  closestCorners,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  Calendar,
  CheckSquare,
  Edit3,
  GripVertical,
  Plus,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { PriorityBadge } from "../../../components/common/StatusBadges";
import PermissionGate from "../../permissions/components/PermissionGate";
import { usePermissions } from "../../permissions/hooks/usePermissions";
import { useWorkspaceData } from "../../../hooks/useWorkspaceData";
import { useAppDataStore } from "../../../stores/appDataStore";
import { formatDate, isTaskOverdue } from "../../../lib/formatters";
import type { Task, TaskStatus } from "../../../types/domain.types";

const COLUMNS: { id: TaskStatus; title: string; dotColor: string }[] = [
  { id: "TODO", title: "To Do", dotColor: "bg-slate-400" },
  { id: "IN_PROGRESS", title: "In Progress", dotColor: "bg-blue-500" },
  { id: "IN_REVIEW", title: "In Review", dotColor: "bg-amber-500" },
  { id: "COMPLETED", title: "Completed", dotColor: "bg-emerald-500" },
];

interface KanbanCardProps {
  task: Task;
  projectKey: string;
  assigneeName: string;
  assigneeInitials: string;
  canDrag: boolean;
  onOpen: (task: Task) => void;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
}

function KanbanCard({
  task,
  projectKey,
  assigneeName,
  assigneeInitials,
  canDrag,
  onOpen,
  onEdit,
  onDelete,
}: KanbanCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: task.id,
    data: { type: "task", status: task.status },
    disabled: !canDrag,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const overdue = isTaskOverdue(task);
  const doneSubs = task.subtasks.filter((s) => s.completed).length;

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`group rounded-xl border border-border bg-card p-3.5 shadow-xs transition hover:border-blue-400 ${
        isDragging ? "opacity-40 shadow-lg" : ""
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-1.5">
          {canDrag && (
            <button
              type="button"
              aria-label={`Drag ${task.code}`}
              className="cursor-grab rounded p-0.5 text-muted-foreground hover:bg-muted active:cursor-grabbing"
              {...attributes}
              {...listeners}
            >
              <GripVertical size={14} />
            </button>
          )}
          <span className="font-mono text-[11px] font-semibold text-blue-600">
            {projectKey} • {task.code}
          </span>
        </div>

        <PriorityBadge priority={task.priority} />
      </div>

      <button
        type="button"
        onClick={() => onOpen(task)}
        className="mt-2 block w-full text-left text-sm font-semibold text-foreground hover:text-blue-600"
      >
        {task.title}
      </button>

      {task.labels.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1">
          {task.labels.slice(0, 3).map((label) => (
            <span
              key={label}
              className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground"
            >
              {label}
            </span>
          ))}
        </div>
      )}

      <div className="mt-3 flex items-center justify-between border-t border-border pt-2.5 text-xs text-muted-foreground">
        <div className="flex items-center gap-2">
          <span
            className={`inline-flex items-center gap-1 ${
              overdue ? "font-semibold text-rose-600" : ""
            }`}
          >
            <Calendar size={12} />
            {formatDate(task.dueDate)}
          </span>
          {task.subtasks.length > 0 && (
            <span className="inline-flex items-center gap-1">
              <CheckSquare size={12} />
              {doneSubs}/{task.subtasks.length}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1">
          <div className="opacity-0 transition group-hover:opacity-100 focus-within:opacity-100 flex items-center">
            <PermissionGate permission="task:update">
              <button
                type="button"
                onClick={() => onEdit(task)}
                aria-label={`Edit ${task.code}`}
                className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-blue-600"
              >
                <Edit3 size={12} />
              </button>
            </PermissionGate>
            <PermissionGate permission="task:delete">
              <button
                type="button"
                onClick={() => onDelete(task)}
                aria-label={`Delete ${task.code}`}
                className="rounded p-1 text-muted-foreground hover:bg-rose-50 hover:text-rose-600"
              >
                <Trash2 size={12} />
              </button>
            </PermissionGate>
          </div>

          <span
            title={assigneeName}
            className="flex h-6 w-6 items-center justify-center rounded-full bg-blue-100 text-[10px] font-bold text-blue-700 dark:bg-blue-950 dark:text-blue-300"
          >
            {assigneeInitials}
          </span>
        </div>
      </div>
    </div>
  );
}

function KanbanColumn({
  id,
  title,
  dotColor,
  tasks,
  projectsMap,
  membersMap,
  canDrag,
  canCreate,
  onCreateInColumn,
  onOpenTask,
  onEditTask,
  onDeleteTask,
}: {
  id: TaskStatus;
  title: string;
  dotColor: string;
  tasks: Task[];
  projectsMap: Map<string, string>;
  membersMap: Map<string, { name: string; initials: string }>;
  canDrag: boolean;
  canCreate: boolean;
  onCreateInColumn: (status: TaskStatus) => void;
  onOpenTask: (task: Task) => void;
  onEditTask: (task: Task) => void;
  onDeleteTask: (task: Task) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id });

  return (
    <div
      ref={setNodeRef}
      className={`flex min-h-[420px] flex-col rounded-xl border border-border bg-muted/30 p-3 transition ${
        isOver ? "ring-2 ring-blue-500/60 bg-blue-50/30 dark:bg-blue-950/20" : ""
      }`}
    >
      <div className="mb-3 flex items-center justify-between px-1">
        <div className="flex items-center gap-2">
          <span className={`h-2.5 w-2.5 rounded-full ${dotColor}`} />
          <h3 className="text-sm font-semibold text-foreground">{title}</h3>
          <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-semibold text-muted-foreground">
            {tasks.length}
          </span>
        </div>

        {canCreate && (
          <button
            type="button"
            onClick={() => onCreateInColumn(id)}
            title={`Add task in ${title}`}
            className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <Plus size={15} />
          </button>
        )}
      </div>

      <SortableContext
        items={tasks.map((t) => t.id)}
        strategy={verticalListSortingStrategy}
      >
        <div className="flex-1 space-y-2.5">
          {tasks.length === 0 ? (
            <div className="flex h-28 items-center justify-center rounded-lg border border-dashed border-border text-xs text-muted-foreground">
              Drop tasks here
            </div>
          ) : (
            tasks.map((task) => {
              const member = task.assigneeId
                ? membersMap.get(task.assigneeId)
                : undefined;
              return (
                <KanbanCard
                  key={task.id}
                  task={task}
                  projectKey={projectsMap.get(task.projectId) ?? "TSK"}
                  assigneeName={member?.name ?? "Unassigned"}
                  assigneeInitials={member?.initials ?? "—"}
                  canDrag={canDrag}
                  onOpen={onOpenTask}
                  onEdit={onEditTask}
                  onDelete={onDeleteTask}
                />
              );
            })
          )}
        </div>
      </SortableContext>
    </div>
  );
}

interface KanbanBoardProps {
  tasks: Task[];
  onCreateInColumn: (status: TaskStatus) => void;
  onOpenTask: (task: Task) => void;
  onEditTask: (task: Task) => void;
  onDeleteTask: (task: Task) => void;
}

export function KanbanBoard({
  tasks,
  onCreateInColumn,
  onOpenTask,
  onEditTask,
  onDeleteTask,
}: KanbanBoardProps) {
  const { projects, members, currentMember, user } = useWorkspaceData();
  const { hasPermission } = usePermissions();
  const moveTaskStatus = useAppDataStore((s) => s.moveTaskStatus);

  const canDrag = hasPermission("task:update");
  const canCreate = hasPermission("task:create");
  const [activeTask, setActiveTask] = useState<Task | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const projectsMap = useMemo(
    () => new Map(projects.map((p) => [p.id, p.key])),
    [projects]
  );

  const membersMap = useMemo(
    () =>
      new Map(
        members.map((m) => [
          m.id,
          { name: m.name, initials: m.avatarInitials },
        ])
      ),
    [members]
  );

  const tasksByColumn = useMemo(() => {
    const map: Record<TaskStatus, Task[]> = {
      TODO: [],
      IN_PROGRESS: [],
      IN_REVIEW: [],
      COMPLETED: [],
    };
    tasks
      .slice()
      .sort((a, b) => a.order - b.order)
      .forEach((task) => {
        map[task.status].push(task);
      });
    return map;
  }, [tasks]);

  const handleDragStart = (event: DragStartEvent) => {
    const found = tasks.find((t) => t.id === event.active.id);
    setActiveTask(found ?? null);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveTask(null);
    const { active, over } = event;
    if (!over) return;

    const draggedId = String(active.id);
    const overId = String(over.id);

    const draggedTask = tasks.find((t) => t.id === draggedId);
    if (!draggedTask) return;

    let targetStatus: TaskStatus = draggedTask.status;
    const isColumn = COLUMNS.some((c) => c.id === overId);

    if (isColumn) {
      targetStatus = overId as TaskStatus;
    } else {
      const overTask = tasks.find((t) => t.id === overId);
      if (overTask) {
        targetStatus = overTask.status;
      }
    }

    if (draggedTask.status !== targetStatus || draggedId !== overId) {
      const targetColumnTasks = tasksByColumn[targetStatus].filter(
        (t) => t.id !== draggedId
      );
      const overIndex = targetColumnTasks.findIndex((t) => t.id === overId);
      const newOrder = overIndex >= 0 ? overIndex : targetColumnTasks.length;

      moveTaskStatus(
        draggedId,
        targetStatus,
        newOrder,
        user?.name || "User",
        currentMember?.id || user?.id || "system"
      );

      if (draggedTask.status !== targetStatus) {
        const colLabel =
          COLUMNS.find((c) => c.id === targetStatus)?.title ?? targetStatus;
        toast.success(`Moved ${draggedTask.code} to ${colLabel}`);
      }
    }
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
    >
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {COLUMNS.map((col) => (
          <KanbanColumn
            key={col.id}
            id={col.id}
            title={col.title}
            dotColor={col.dotColor}
            tasks={tasksByColumn[col.id]}
            projectsMap={projectsMap}
            membersMap={membersMap}
            canDrag={canDrag}
            canCreate={canCreate}
            onCreateInColumn={onCreateInColumn}
            onOpenTask={onOpenTask}
            onEditTask={onEditTask}
            onDeleteTask={onDeleteTask}
          />
        ))}
      </div>

      <DragOverlay>
        {activeTask ? (
          <div className="w-72 rounded-xl border border-blue-500 bg-card p-3.5 shadow-2xl">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs font-semibold text-blue-600">
                {activeTask.code}
              </span>
              <PriorityBadge priority={activeTask.priority} />
            </div>
            <p className="mt-2 text-sm font-semibold text-foreground">
              {activeTask.title}
            </p>
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}

