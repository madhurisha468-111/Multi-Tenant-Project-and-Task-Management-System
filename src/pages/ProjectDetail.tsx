import { useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Calendar,
  CheckSquare,
  Edit3,
  MessageSquare,
  Pin,
  Plus,
  Send,
  Trash2,
  Users,
  Activity,
} from "lucide-react";
import { toast } from "sonner";
import { useWorkspaceData } from "../hooks/useWorkspaceData";
import { useAppDataStore } from "../stores/appDataStore";
import { usePermissions } from "../features/permissions/hooks/usePermissions";
import PermissionGate from "../features/permissions/components/PermissionGate";
import {
  computeProjectProgress,
  formatDate,
  formatRelativeTime,
} from "../lib/formatters";
import {
  PriorityBadge,
  ProjectStatusBadge,
  RoleBadge,
  TaskStatusBadge,
} from "../components/common/StatusBadges";
import { Button } from "../components/ui/button";
import { EmptyState } from "../components/common/EmptyState";
import { ConfirmDialog } from "../components/common/ConfirmDialog";
import { ProjectFormModal } from "../features/projects/components/ProjectFormModal";

function ProjectDetail() {
  const { projectId } = useParams<{ projectId: string }>();
  const navigate = useNavigate();
  const {
    workspaceId,
    projects,
    tasks,
    members,
    discussions,
    activities,
    currentMember,
    user,
  } = useWorkspaceData();
  const { hasPermission } = usePermissions();

  const deleteProject = useAppDataStore((s) => s.deleteProject);
  const addProjectDiscussion = useAppDataStore((s) => s.addProjectDiscussion);
  const addDiscussionReply = useAppDataStore((s) => s.addDiscussionReply);
  const togglePinDiscussion = useAppDataStore((s) => s.togglePinDiscussion);

  const project = projects.find((p) => p.id === projectId);
  const [activeTab, setActiveTab] = useState<
    "tasks" | "discussions" | "team" | "activity"
  >("tasks");
  const [editOpen, setEditOpen] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  const [discussionTitle, setDiscussionTitle] = useState("");
  const [discussionContent, setDiscussionContent] = useState("");
  const [replyTextById, setReplyTextById] = useState<Record<string, string>>({});

  const projectTasks = useMemo(
    () => tasks.filter((t) => t.projectId === projectId),
    [tasks, projectId]
  );

  const projectDiscussions = useMemo(
    () =>
      discussions
        .filter((d) => d.projectId === projectId)
        .slice()
        .sort((a, b) => Number(b.pinned) - Number(a.pinned)),
    [discussions, projectId]
  );

  const projectActivities = useMemo(
    () =>
      activities.filter(
        (a) =>
          a.entityId === projectId ||
          projectTasks.some((t) => t.id === a.entityId)
      ),
    [activities, projectId, projectTasks]
  );

  if (!project) {
    return (
      <div className="space-y-4">
        <Button variant="outline" onClick={() => navigate("/projects")}>
          <ArrowLeft size={16} /> Back to Projects
        </Button>
        <EmptyState
          icon={CheckSquare}
          title="Project not found"
          description="This project either does not exist or belongs to another workspace."
        />
      </div>
    );
  }

  const progress = computeProjectProgress(project, tasks);
  const manager = members.find((m) => m.id === project.managerId);
  const teamRoster = members.filter((m) => project.memberIds.includes(m.id));

  const handleCreateDiscussion = (e: React.FormEvent) => {
    e.preventDefault();
    if (!discussionTitle.trim() || !discussionContent.trim()) {
      toast.error("Please enter both a discussion title and message.");
      return;
    }

    addProjectDiscussion({
      workspaceId,
      projectId: project.id,
      authorId: currentMember?.id || user?.id || "system",
      authorName: user?.name || "User",
      authorInitials: user?.avatarInitials || "US",
      title: discussionTitle,
      content: discussionContent,
    });

    setDiscussionTitle("");
    setDiscussionContent("");
    toast.success("Discussion thread posted.");
  };

  const handleReply = (discussionId: string) => {
    const content = (replyTextById[discussionId] || "").trim();
    if (!content) return;

    addDiscussionReply(discussionId, {
      authorId: currentMember?.id || user?.id || "system",
      authorName: user?.name || "User",
      authorInitials: user?.avatarInitials || "US",
      content,
    });

    setReplyTextById((prev) => ({ ...prev, [discussionId]: "" }));
    toast.success("Reply added.");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate("/projects")}
          >
            <ArrowLeft size={15} />
            Projects
          </Button>
          <span className="rounded-md bg-blue-50 px-2.5 py-1 font-mono text-xs font-bold text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
            {project.key}
          </span>
          <ProjectStatusBadge status={project.status} />
          <PriorityBadge priority={project.priority} />
        </div>

        <div className="flex items-center gap-2">
          <PermissionGate permission="project:update">
            <Button variant="outline" size="sm" onClick={() => setEditOpen(true)}>
              <Edit3 size={15} />
              Edit Project
            </Button>
          </PermissionGate>
          <PermissionGate permission="project:delete">
            <Button
              variant="destructive"
              size="sm"
              onClick={() => setConfirmDeleteOpen(true)}
            >
              <Trash2 size={15} />
              Delete
            </Button>
          </PermissionGate>
        </div>
      </div>

      {/* Header Summary Card */}
      <div className="rounded-xl border border-border bg-card p-6 shadow-xs">
        <h1 className="text-2xl font-bold text-foreground">{project.name}</h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground">
          {project.description}
        </p>

        <div className="mt-5 grid gap-4 border-t border-border pt-5 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <p className="text-xs text-muted-foreground">Project Manager</p>
            <p className="mt-1 font-medium text-foreground">
              {manager?.name ?? "Unassigned"}
            </p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Timeline</p>
            <p className="mt-1 flex items-center gap-1.5 text-sm font-medium text-foreground">
              <Calendar size={14} className="text-muted-foreground" />
              {formatDate(project.startDate)} → {formatDate(project.deadline)}
            </p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Completion Progress</p>
            <div className="mt-1.5 flex items-center gap-2">
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-blue-600"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <span className="text-sm font-semibold">{progress}%</span>
            </div>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Tags</p>
            <div className="mt-1 flex flex-wrap gap-1.5">
              {project.tags.length === 0 ? (
                <span className="text-xs text-muted-foreground">None</span>
              ) : (
                project.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-md bg-muted px-2 py-0.5 text-xs font-medium text-foreground"
                  >
                    {tag}
                  </span>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-border pb-2">
        {(
          [
            { id: "tasks", label: `Tasks (${projectTasks.length})`, icon: CheckSquare },
            {
              id: "discussions",
              label: `Discussions (${projectDiscussions.length})`,
              icon: MessageSquare,
            },
            { id: "team", label: `Team (${teamRoster.length})`, icon: Users },
            {
              id: "activity",
              label: `Activity (${projectActivities.length})`,
              icon: Activity,
            },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition ${
                active
                  ? "bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
            >
              <Icon size={15} />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      {activeTab === "tasks" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold">Project Tasks</h2>
            {hasPermission("task:create") && (
              <Button
                size="sm"
                onClick={() => navigate(`/tasks?new=1&projectId=${project.id}`)}
              >
                <Plus size={15} />
                Add Task
              </Button>
            )}
          </div>

          {projectTasks.length === 0 ? (
            <EmptyState
              icon={CheckSquare}
              title="No tasks in this project"
              description="Create a task or open the Kanban board to start tracking execution."
            />
          ) : (
            <div className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
              {projectTasks.map((task) => {
                const assignee = members.find((m) => m.id === task.assigneeId);
                return (
                  <button
                    key={task.id}
                    type="button"
                    onClick={() => navigate(`/tasks?taskId=${task.id}`)}
                    className="flex w-full flex-wrap items-center justify-between gap-3 px-4 py-3.5 text-left transition hover:bg-muted/40"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-blue-600">
                          {task.code}
                        </span>
                        <span className="truncate text-sm font-medium text-foreground">
                          {task.title}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        Assignee: {assignee?.name ?? "Unassigned"} • Due{" "}
                        {formatDate(task.dueDate)}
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
      )}

      {activeTab === "discussions" && (
        <div className="grid gap-6 lg:grid-cols-3">
          <form
            onSubmit={handleCreateDiscussion}
            className="h-fit space-y-3 rounded-xl border border-border bg-card p-5"
          >
            <h3 className="font-semibold text-foreground">Start a Discussion</h3>
            <input
              value={discussionTitle}
              onChange={(e) => setDiscussionTitle(e.target.value)}
              placeholder="Topic title..."
              className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:border-blue-500"
            />
            <textarea
              rows={4}
              value={discussionContent}
              onChange={(e) => setDiscussionContent(e.target.value)}
              placeholder="Share architectural notes, blockers, or decisions..."
              className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:border-blue-500"
            />
            <Button type="submit" className="w-full">
              <Send size={15} />
              Post Discussion
            </Button>
          </form>

          <div className="space-y-4 lg:col-span-2">
            {projectDiscussions.length === 0 ? (
              <EmptyState
                icon={MessageSquare}
                title="No discussions yet"
                description="Start a thread to collaborate on release milestones or technical decisions."
              />
            ) : (
              projectDiscussions.map((disc) => (
                <div
                  key={disc.id}
                  className="rounded-xl border border-border bg-card p-5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-100 text-xs font-bold text-blue-700">
                        {disc.authorInitials}
                      </div>
                      <div>
                        <h4 className="font-semibold text-foreground">
                          {disc.title}
                        </h4>
                        <p className="text-xs text-muted-foreground">
                          {disc.authorName} • {formatRelativeTime(disc.createdAt)}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => togglePinDiscussion(disc.id)}
                      title={disc.pinned ? "Unpin thread" : "Pin thread"}
                      className={`rounded-lg p-1.5 transition ${
                        disc.pinned
                          ? "bg-amber-100 text-amber-700"
                          : "text-muted-foreground hover:bg-muted"
                      }`}
                    >
                      <Pin size={15} />
                    </button>
                  </div>

                  <p className="mt-3 text-sm leading-relaxed text-foreground/90">
                    {disc.content}
                  </p>

                  {disc.replies.length > 0 && (
                    <div className="mt-4 space-y-2.5 border-l-2 border-border pl-4">
                      {disc.replies.map((rep) => (
                        <div key={rep.id} className="text-sm">
                          <span className="font-semibold">{rep.authorName}</span>{" "}
                          <span className="text-xs text-muted-foreground">
                            • {formatRelativeTime(rep.createdAt)}
                          </span>
                          <p className="mt-0.5 text-muted-foreground">
                            {rep.content}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="mt-4 flex gap-2">
                    <input
                      value={replyTextById[disc.id] || ""}
                      onChange={(e) =>
                        setReplyTextById((prev) => ({
                          ...prev,
                          [disc.id]: e.target.value,
                        }))
                      }
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleReply(disc.id);
                        }
                      }}
                      placeholder="Write a reply..."
                      className="flex-1 rounded-lg border border-input bg-background px-3 py-1.5 text-sm outline-none focus:border-blue-500"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleReply(disc.id)}
                    >
                      Reply
                    </Button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {activeTab === "team" && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {teamRoster.map((member) => (
            <div
              key={member.id}
              className="flex items-center gap-3 rounded-xl border border-border bg-card p-4"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-100 text-sm font-bold text-blue-700">
                {member.avatarInitials}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold text-foreground">
                  {member.name}
                </p>
                <p className="truncate text-xs text-muted-foreground">
                  {member.jobTitle}
                </p>
              </div>
              <RoleBadge role={member.role} />
            </div>
          ))}
        </div>
      )}

      {activeTab === "activity" && (
        <div className="rounded-xl border border-border bg-card p-5">
          {projectActivities.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              No activity logged for this project yet.
            </p>
          ) : (
            <div className="space-y-4">
              {projectActivities.map((act) => (
                <div
                  key={act.id}
                  className="flex items-start gap-3 border-b border-border pb-3 last:border-0 last:pb-0"
                >
                  <div className="mt-1.5 h-2 w-2 rounded-full bg-blue-600" />
                  <div>
                    <p className="text-sm text-foreground">
                      <strong>{act.actorName}</strong> {act.action}{" "}
                      <span className="font-medium text-blue-600">
                        {act.entityTitle}
                      </span>
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {act.details} • {formatRelativeTime(act.createdAt)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <ProjectFormModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        editingProject={project}
      />

      <ConfirmDialog
        open={confirmDeleteOpen}
        onClose={() => setConfirmDeleteOpen(false)}
        onConfirm={() => {
          deleteProject(
            project.id,
            user?.name || "User",
            currentMember?.id || user?.id || "system"
          );
          toast.success(`Project "${project.name}" deleted.`);
          navigate("/projects", { replace: true });
        }}
        title="Delete Project"
        description={`Permanently delete "${project.name}" and all of its tasks? This action cannot be undone.`}
        confirmLabel="Delete Project"
      />
    </div>
  );
}

export default ProjectDetail;

