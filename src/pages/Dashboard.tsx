import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  FolderKanban,
  CheckCircle2,
  Clock,
  AlertCircle,
  Users,
  Layers,
  ListTodo,
  CalendarClock,
  ArrowRight,
  Activity,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useWorkspaceData } from "../hooks/useWorkspaceData";
import {
  computeProjectProgress,
  formatDate,
  formatRelativeTime,
  isTaskOverdue,
} from "../lib/formatters";
import { PriorityBadge, TaskStatusBadge } from "../components/common/StatusBadges";
import { Button } from "../components/ui/button";
import PermissionGate from "../features/permissions/components/PermissionGate";

const STATUS_COLORS: Record<string, string> = {
  "To Do": "#94a3b8",
  "In Progress": "#3b82f6",
  "In Review": "#f59e0b",
  Completed: "#10b981",
};

function Dashboard() {
  const navigate = useNavigate();
  const {
    user,
    activeWorkspace,
    currentMember,
    projects,
    tasks,
    members,
    activities,
  } = useWorkspaceData();

  const metrics = useMemo(() => {
    const activeProjects = projects.filter((p) => p.status === "ACTIVE").length;
    const completedProjects = projects.filter(
      (p) => p.status === "COMPLETED"
    ).length;
    const pendingTasks = tasks.filter((t) => t.status !== "COMPLETED").length;
    const completedTasks = tasks.filter((t) => t.status === "COMPLETED").length;
    const overdueTasks = tasks.filter((t) => isTaskOverdue(t)).length;

    return {
      totalProjects: projects.length,
      activeProjects,
      completedProjects,
      totalTasks: tasks.length,
      pendingTasks,
      completedTasks,
      overdueTasks,
      teamMembers: members.length,
    };
  }, [projects, tasks, members]);

  const projectProgressData = useMemo(
    () =>
      projects.slice(0, 6).map((p) => ({
        name: p.key,
        fullName: p.name,
        progress: computeProjectProgress(p, tasks),
      })),
    [projects, tasks]
  );

  const taskStatusData = useMemo(
    () =>
      [
        {
          name: "To Do",
          value: tasks.filter((t) => t.status === "TODO").length,
        },
        {
          name: "In Progress",
          value: tasks.filter((t) => t.status === "IN_PROGRESS").length,
        },
        {
          name: "In Review",
          value: tasks.filter((t) => t.status === "IN_REVIEW").length,
        },
        {
          name: "Completed",
          value: tasks.filter((t) => t.status === "COMPLETED").length,
        },
      ].filter((item) => item.value > 0),
    [tasks]
  );

  const upcomingDeadlines = useMemo(
    () =>
      tasks
        .filter((t) => t.status !== "COMPLETED")
        .slice()
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
        .slice(0, 5),
    [tasks]
  );

  const myTasks = useMemo(() => {
    if (!currentMember) return [];
    return tasks
      .filter((t) => t.assigneeId === currentMember.id)
      .slice()
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
      .slice(0, 5);
  }, [tasks, currentMember]);

  const kpiCards = [
    {
      title: "Total Projects",
      value: metrics.totalProjects,
      subtitle: `${metrics.activeProjects} active • ${metrics.completedProjects} completed`,
      icon: FolderKanban,
      color: "text-blue-600",
      bg: "bg-blue-50 dark:bg-blue-950/50",
    },
    {
      title: "Active Projects",
      value: metrics.activeProjects,
      subtitle: `${metrics.completedProjects} completed overall`,
      icon: Layers,
      color: "text-indigo-600",
      bg: "bg-indigo-50 dark:bg-indigo-950/50",
    },
    {
      title: "Total Tasks",
      value: metrics.totalTasks,
      subtitle: `${metrics.completedTasks} completed`,
      icon: ListTodo,
      color: "text-emerald-600",
      bg: "bg-emerald-50 dark:bg-emerald-950/50",
    },
    {
      title: "Pending Tasks",
      value: metrics.pendingTasks,
      subtitle: `${metrics.overdueTasks} overdue right now`,
      icon: Clock,
      color: "text-amber-600",
      bg: "bg-amber-50 dark:bg-amber-950/50",
    },
    {
      title: "Overdue Tasks",
      value: metrics.overdueTasks,
      subtitle: metrics.overdueTasks > 0 ? "Needs attention" : "All on schedule",
      icon: AlertCircle,
      color: "text-rose-600",
      bg: "bg-rose-50 dark:bg-rose-950/50",
    },
    {
      title: "Team Members",
      value: metrics.teamMembers,
      subtitle: `${members.filter((m) => m.status === "ACTIVE").length} active seats`,
      icon: Users,
      color: "text-violet-600",
      bg: "bg-violet-50 dark:bg-violet-950/50",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Dashboard
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Welcome back, {user?.name}. Live metrics for{" "}
            <strong className="font-medium text-foreground">
              {activeWorkspace?.name}
            </strong>
            .
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" onClick={() => navigate("/tasks")}>
            Open Kanban Board
          </Button>
          <PermissionGate permission="project:create">
            <Button onClick={() => navigate("/projects?new=1")}>
              New Project
            </Button>
          </PermissionGate>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.title}
              className="rounded-xl border border-border bg-card p-4 shadow-xs transition hover:border-blue-300"
            >
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-muted-foreground">
                  {card.title}
                </p>
                <div className={`rounded-lg p-2 ${card.bg}`}>
                  <Icon size={16} className={card.color} />
                </div>
              </div>
              <p className="mt-3 text-2xl font-bold tracking-tight text-foreground">
                {card.value}
              </p>
              <p className="mt-1 truncate text-[11px] text-muted-foreground">
                {card.subtitle}
              </p>
            </div>
          );
        })}
      </div>

      {/* Charts */}
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="rounded-xl border border-border bg-card p-5 shadow-xs">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-semibold text-foreground">
                Project Progress (%)
              </h2>
              <p className="text-xs text-muted-foreground">
                Computed live from project task completion
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate("/projects")}
              className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:underline"
            >
              All projects <ArrowRight size={13} />
            </button>
          </div>

          {projectProgressData.length === 0 ? (
            <div className="flex h-60 items-center justify-center text-sm text-muted-foreground">
              No projects in this workspace yet.
            </div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={projectProgressData}>
                  <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.25} />
                  <XAxis dataKey="name" fontSize={12} />
                  <YAxis domain={[0, 100]} fontSize={12} unit="%" />
                  <Tooltip
                    formatter={(value) => [`${value}%`, "Progress"]}
                    labelFormatter={(_label, payload) =>
                      payload?.[0]?.payload?.fullName || ""
                    }
                  />
                  <Bar dataKey="progress" fill="#2563eb" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="rounded-xl border border-border bg-card p-5 shadow-xs">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-semibold text-foreground">
                Task Status Distribution
              </h2>
              <p className="text-xs text-muted-foreground">
                Real-time breakdown across Kanban stages
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate("/tasks")}
              className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:underline"
            >
              View tasks <ArrowRight size={13} />
            </button>
          </div>

          {taskStatusData.length === 0 ? (
            <div className="flex h-60 items-center justify-center text-sm text-muted-foreground">
              No tasks created yet.
            </div>
          ) : (
            <div className="grid items-center gap-4 sm:grid-cols-2">
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={taskStatusData}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={50}
                      outerRadius={80}
                      paddingAngle={3}
                    >
                      {taskStatusData.map((entry) => (
                        <Cell
                          key={entry.name}
                          fill={STATUS_COLORS[entry.name] || "#64748b"}
                        />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="space-y-2.5">
                {taskStatusData.map((item) => (
                  <div
                    key={item.name}
                    className="flex items-center justify-between rounded-lg border border-border px-3 py-2 text-sm"
                  >
                    <span className="flex items-center gap-2 font-medium">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{
                          backgroundColor: STATUS_COLORS[item.name] || "#64748b",
                        }}
                      />
                      {item.name}
                    </span>
                    <span className="font-semibold">{item.value}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Bottom 3 Panels: Personal Tasks, Upcoming Deadlines, Recent Activity */}
      <div className="grid gap-5 lg:grid-cols-3">
        {/* Personal Task Overview */}
        <div className="rounded-xl border border-border bg-card p-5 shadow-xs">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CheckCircle2 size={18} className="text-blue-600" />
              <h2 className="font-semibold text-foreground">My Assigned Tasks</h2>
            </div>
            <span className="text-xs font-medium text-muted-foreground">
              {myTasks.length} shown
            </span>
          </div>

          {myTasks.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No tasks currently assigned to you.
            </p>
          ) : (
            <div className="space-y-2.5">
              {myTasks.map((task) => (
                <button
                  key={task.id}
                  type="button"
                  onClick={() => navigate(`/tasks?taskId=${task.id}`)}
                  className="flex w-full flex-col gap-1.5 rounded-lg border border-border p-3 text-left transition hover:border-blue-400 hover:bg-muted/30"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-blue-600">
                      {task.code}
                    </span>
                    <TaskStatusBadge status={task.status} />
                  </div>
                  <p className="line-clamp-1 text-sm font-medium text-foreground">
                    {task.title}
                  </p>
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>Due {formatDate(task.dueDate)}</span>
                    <PriorityBadge priority={task.priority} />
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Upcoming Deadlines */}
        <div className="rounded-xl border border-border bg-card p-5 shadow-xs">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CalendarClock size={18} className="text-amber-600" />
              <h2 className="font-semibold text-foreground">
                Upcoming & Overdue Deadlines
              </h2>
            </div>
          </div>

          {upcomingDeadlines.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No pending deadlines.
            </p>
          ) : (
            <div className="space-y-2.5">
              {upcomingDeadlines.map((task) => {
                const overdue = isTaskOverdue(task);
                return (
                  <button
                    key={task.id}
                    type="button"
                    onClick={() => navigate(`/tasks?taskId=${task.id}`)}
                    className="flex w-full items-center justify-between gap-3 rounded-lg border border-border p-3 text-left transition hover:border-blue-400 hover:bg-muted/30"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-foreground">
                        {task.title}
                      </p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {task.code}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        overdue
                          ? "bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300"
                          : "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                      }`}
                    >
                      {overdue ? "Overdue • " : ""}
                      {formatDate(task.dueDate)}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Recent Activity */}
        <div className="rounded-xl border border-border bg-card p-5 shadow-xs">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Activity size={18} className="text-emerald-600" />
              <h2 className="font-semibold text-foreground">Recent Activity</h2>
            </div>
          </div>

          {activities.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No recent activity recorded.
            </p>
          ) : (
            <div className="space-y-3">
              {activities.slice(0, 6).map((act) => (
                <div
                  key={act.id}
                  className="flex items-start gap-3 border-b border-border pb-3 last:border-0 last:pb-0"
                >
                  <div className="mt-1 h-2 w-2 shrink-0 rounded-full bg-blue-600" />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs leading-relaxed text-foreground">
                      <strong className="font-semibold">{act.actorName}</strong>{" "}
                      {act.action}{" "}
                      <span className="font-medium text-blue-600">
                        {act.entityTitle}
                      </span>
                    </p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      {formatRelativeTime(act.createdAt)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default Dashboard;
