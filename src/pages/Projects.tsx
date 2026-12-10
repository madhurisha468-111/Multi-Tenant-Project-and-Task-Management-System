import { useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import type { LegacyColumnDef } from "@tanstack/react-table/legacy";
import {
  Edit3,
  ExternalLink,
  FolderKanban,
  LayoutGrid,
  List,
  Plus,
  Search,
  Trash2,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import PermissionGate from "../features/permissions/components/PermissionGate";
import { usePermissions } from "../features/permissions/hooks/usePermissions";
import { useWorkspaceData } from "../hooks/useWorkspaceData";
import { useAppDataStore } from "../stores/appDataStore";
import { computeProjectProgress, formatDate } from "../lib/formatters";
import { Button } from "../components/ui/button";
import {
  PriorityBadge,
  ProjectStatusBadge,
} from "../components/common/StatusBadges";
import { DataTable } from "../components/common/DataTable";
import { EmptyState } from "../components/common/EmptyState";
import { ConfirmDialog } from "../components/common/ConfirmDialog";
import { ProjectFormModal } from "../features/projects/components/ProjectFormModal";
import type { PriorityLevel, Project, ProjectStatus } from "../types/domain.types";

interface ProjectRow extends Project {
  progress: number;
  taskCount: number;
  managerName: string;
}

function Projects() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { projects, tasks, members, currentMember, user } = useWorkspaceData();
  const { hasPermission } = usePermissions();
  const deleteProject = useAppDataStore((s) => s.deleteProject);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | ProjectStatus>("ALL");
  const [priorityFilter, setPriorityFilter] = useState<"ALL" | PriorityLevel>("ALL");
  const [viewMode, setViewMode] = useState<"grid" | "table">("grid");

  const [modalOpen, setModalOpen] = useState(
    () => searchParams.get("new") === "1" && hasPermission("project:create")
  );
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [deletingProject, setDeletingProject] = useState<Project | null>(null);

  const isModalOpen =
    modalOpen ||
    (searchParams.get("new") === "1" && hasPermission("project:create"));

  const enrichedProjects: ProjectRow[] = useMemo(() => {
    const q = search.trim().toLowerCase();
    return projects
      .filter((p) => {
        if (statusFilter !== "ALL" && p.status !== statusFilter) return false;
        if (priorityFilter !== "ALL" && p.priority !== priorityFilter)
          return false;
        if (
          q &&
          !p.name.toLowerCase().includes(q) &&
          !p.key.toLowerCase().includes(q) &&
          !p.description.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .map((p) => {
        const manager = members.find((m) => m.id === p.managerId);
        const projectTasks = tasks.filter((t) => t.projectId === p.id);
        return {
          ...p,
          progress: computeProjectProgress(p, tasks),
          taskCount: projectTasks.length,
          managerName: manager?.name ?? "Unassigned",
        };
      });
  }, [projects, tasks, members, search, statusFilter, priorityFilter]);

  const columns: LegacyColumnDef<ProjectRow, unknown>[] = useMemo(
    () => [
      {
        accessorKey: "key",
        header: "Key",
        cell: ({ row }) => (
          <span className="font-mono text-xs font-semibold text-blue-600">
            {row.original.key}
          </span>
        ),
      },
      {
        accessorKey: "name",
        header: "Project",
        cell: ({ row }) => (
          <div>
            <p className="font-semibold text-foreground">{row.original.name}</p>
            <p className="line-clamp-1 max-w-xs text-xs text-muted-foreground">
              {row.original.description}
            </p>
          </div>
        ),
      },
      {
        accessorKey: "status",
        header: "Status",
        cell: ({ row }) => <ProjectStatusBadge status={row.original.status} />,
      },
      {
        accessorKey: "priority",
        header: "Priority",
        cell: ({ row }) => <PriorityBadge priority={row.original.priority} />,
      },
      {
        accessorKey: "managerName",
        header: "Manager",
      },
      {
        accessorKey: "progress",
        header: "Progress",
        cell: ({ row }) => (
          <div className="flex min-w-28 items-center gap-2">
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-blue-600"
                style={{ width: `${row.original.progress}%` }}
              />
            </div>
            <span className="text-xs font-medium">{row.original.progress}%</span>
          </div>
        ),
      },
      {
        accessorKey: "deadline",
        header: "Deadline",
        cell: ({ row }) => (
          <span className="text-xs text-muted-foreground">
            {formatDate(row.original.deadline)}
          </span>
        ),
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
            <button
              type="button"
              onClick={() => navigate(`/projects/${row.original.id}`)}
              title="Open project details"
              className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <ExternalLink size={15} />
            </button>
            <PermissionGate permission="project:update">
              <button
                type="button"
                onClick={() => {
                  setEditingProject(row.original);
                  setModalOpen(true);
                }}
                title="Edit project"
                className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-blue-600"
              >
                <Edit3 size={15} />
              </button>
            </PermissionGate>
            <PermissionGate permission="project:delete">
              <button
                type="button"
                onClick={() => setDeletingProject(row.original)}
                title="Delete project"
                className="rounded-md p-1.5 text-muted-foreground hover:bg-rose-50 hover:text-rose-600"
              >
                <Trash2 size={15} />
              </button>
            </PermissionGate>
          </div>
        ),
      },
    ],
    [navigate]
  );

  const handleConfirmDelete = () => {
    if (!deletingProject) return;
    deleteProject(
      deletingProject.id,
      user?.name || "User",
      currentMember?.id || user?.id || "system"
    );
    toast.success(`Deleted project "${deletingProject.name}".`);
    setDeletingProject(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Projects
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Track initiatives, deadlines, progress, and team ownership across your
            workspace.
          </p>
        </div>

        <PermissionGate
          permission="project:create"
          fallback={
            <span className="rounded-lg border border-border bg-muted/50 px-3 py-1.5 text-xs text-muted-foreground">
              Member role: Read-only project access
            </span>
          }
        >
          <Button
            onClick={() => {
              setEditingProject(null);
              setModalOpen(true);
            }}
          >
            <Plus size={16} />
            Create Project
          </Button>
        </PermissionGate>
      </div>

      {/* Filters Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-3.5">
        <div className="flex flex-1 flex-wrap items-center gap-3">
          <div className="flex min-w-52 flex-1 items-center gap-2 rounded-lg border border-input bg-background px-3 py-1.5">
            <Search size={15} className="text-muted-foreground" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by project name, key, or description..."
              className="w-full bg-transparent text-sm outline-none"
            />
          </div>

          <select
            aria-label="Filter by project status"
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as "ALL" | ProjectStatus)
            }
            className="rounded-lg border border-input bg-background px-3 py-1.5 text-sm outline-none"
          >
            <option value="ALL">All Statuses</option>
            <option value="PLANNING">Planning</option>
            <option value="ACTIVE">Active</option>
            <option value="ON_HOLD">On Hold</option>
            <option value="COMPLETED">Completed</option>
            <option value="ARCHIVED">Archived</option>
          </select>

          <select
            aria-label="Filter by project priority"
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

          {(search || statusFilter !== "ALL" || priorityFilter !== "ALL") && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                setSearch("");
                setStatusFilter("ALL");
                setPriorityFilter("ALL");
              }}
            >
              Reset
            </Button>
          )}
        </div>

        <div className="flex items-center rounded-lg border border-border bg-muted/40 p-0.5">
          <button
            type="button"
            onClick={() => setViewMode("grid")}
            aria-label="Grid view"
            className={`rounded-md p-1.5 transition ${
              viewMode === "grid"
                ? "bg-card text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <LayoutGrid size={16} />
          </button>
          <button
            type="button"
            onClick={() => setViewMode("table")}
            aria-label="Table view"
            className={`rounded-md p-1.5 transition ${
              viewMode === "table"
                ? "bg-card text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <List size={16} />
          </button>
        </div>
      </div>

      {/* Content */}
      {enrichedProjects.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title="No matching projects"
          description="Try adjusting your search or filters, or create a new project to kick off work."
          action={
            hasPermission("project:create") ? (
              <Button
                onClick={() => {
                  setEditingProject(null);
                  setModalOpen(true);
                }}
              >
                <Plus size={16} />
                Create Project
              </Button>
            ) : undefined
          }
        />
      ) : viewMode === "table" ? (
        <DataTable
          data={enrichedProjects}
          columns={columns}
          pageSize={8}
          onRowClick={(row) => navigate(`/projects/${row.id}`)}
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {enrichedProjects.map((project) => (
            <div
              key={project.id}
              className="flex flex-col justify-between rounded-xl border border-border bg-card p-5 shadow-xs transition hover:border-blue-400"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="rounded-md bg-blue-50 px-2 py-0.5 font-mono text-xs font-semibold text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
                      {project.key}
                    </span>
                    <ProjectStatusBadge status={project.status} />
                  </div>
                  <PriorityBadge priority={project.priority} />
                </div>

                <button
                  type="button"
                  onClick={() => navigate(`/projects/${project.id}`)}
                  className="mt-3 block text-left text-base font-semibold text-foreground hover:text-blue-600"
                >
                  {project.name}
                </button>
                <p className="mt-1.5 line-clamp-2 text-sm text-muted-foreground">
                  {project.description}
                </p>

                <div className="mt-4">
                  <div className="mb-1.5 flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">
                      Progress ({project.taskCount} tasks)
                    </span>
                    <span className="font-semibold text-foreground">
                      {project.progress}%
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-blue-600 transition-all"
                      style={{ width: `${project.progress}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-border pt-3.5 text-xs text-muted-foreground">
                <div className="space-y-0.5">
                  <p className="font-medium text-foreground">
                    Lead: {project.managerName}
                  </p>
                  <p className="flex items-center gap-1">
                    <Users size={12} /> {project.memberIds.length} members • Due{" "}
                    {formatDate(project.deadline)}
                  </p>
                </div>

                <div className="flex items-center gap-1">
                  <Button
                    type="button"
                    variant="outline"
                    size="xs"
                    onClick={() => navigate(`/projects/${project.id}`)}
                  >
                    Open
                  </Button>
                  <PermissionGate permission="project:update">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingProject(project);
                        setModalOpen(true);
                      }}
                      title="Edit project"
                      className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-blue-600"
                    >
                      <Edit3 size={14} />
                    </button>
                  </PermissionGate>
                  <PermissionGate permission="project:delete">
                    <button
                      type="button"
                      onClick={() => setDeletingProject(project)}
                      title="Delete project"
                      className="rounded-md p-1.5 text-muted-foreground hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 size={14} />
                    </button>
                  </PermissionGate>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <ProjectFormModal
        open={isModalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingProject(null);
          if (searchParams.has("new")) {
            setSearchParams({}, { replace: true });
          }
        }}
        editingProject={editingProject}
      />

      <ConfirmDialog
        open={Boolean(deletingProject)}
        onClose={() => setDeletingProject(null)}
        onConfirm={handleConfirmDelete}
        title="Delete Project"
        description={`Are you sure you want to delete "${deletingProject?.name}"? All tasks and project discussions inside this project will also be permanently removed.`}
        confirmLabel="Delete Project"
      />
    </div>
  );
}

export default Projects;
