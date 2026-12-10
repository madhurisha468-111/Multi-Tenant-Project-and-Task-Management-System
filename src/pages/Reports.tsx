import { useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  TrendingUp,
  Users,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { toast } from "sonner";
import { usePermissions } from "../features/permissions/hooks/usePermissions";
import { AccessDeniedState } from "../components/common/EmptyState";
import { useWorkspaceData } from "../hooks/useWorkspaceData";
import {
  computeProjectProgress,
  exportRowsToCsv,
  formatDate,
  isTaskOverdue,
} from "../lib/formatters";
import { Button } from "../components/ui/button";
import { PriorityBadge, TaskStatusBadge } from "../components/common/StatusBadges";

function Reports() {
  const { hasPermission } = usePermissions();
  const { activeWorkspace, projects, tasks, members } = useWorkspaceData();

  const [startDate, setStartDate] = useState("2026-08-01");
  const [endDate, setEndDate] = useState("2027-03-01");

  const filteredTasks = useMemo(
    () =>
      tasks.filter((t) => {
        if (startDate && t.dueDate < startDate) return false;
        if (endDate && t.dueDate > endDate) return false;
        return true;
      }),
    [tasks, startDate, endDate]
  );

  const projectProgressChart = useMemo(
    () =>
      projects.map((p) => {
        const pTasks = filteredTasks.filter((t) => t.projectId === p.id);
        return {
          name: p.key,
          completed: pTasks.filter((t) => t.status === "COMPLETED").length,
          remaining: pTasks.filter((t) => t.status !== "COMPLETED").length,
          progress: computeProjectProgress(p, tasks),
        };
      }),
    [projects, filteredTasks, tasks]
  );

  const taskCompletionByPriority = useMemo(
    () =>
      (["LOW", "MEDIUM", "HIGH", "CRITICAL"] as const).map((prio) => {
        const subset = filteredTasks.filter((t) => t.priority === prio);
        return {
          priority: prio,
          Completed: subset.filter((t) => t.status === "COMPLETED").length,
          Open: subset.filter((t) => t.status !== "COMPLETED").length,
        };
      }),
    [filteredTasks]
  );

  const teamProductivityRows = useMemo(
    () =>
      members.map((m) => {
        const assigned = filteredTasks.filter((t) => t.assigneeId === m.id);
        const completed = assigned.filter((t) => t.status === "COMPLETED");
        const overdue = assigned.filter((t) => isTaskOverdue(t));
        const openHours = assigned
          .filter((t) => t.status !== "COMPLETED")
          .reduce((sum, t) => sum + (t.estimatedHours || 0), 0);

        return {
          id: m.id,
          name: m.name,
          role: m.role,
          department: m.department,
          totalTasks: assigned.length,
          completedCount: completed.length,
          overdueCount: overdue.length,
          openHours,
          capacityHours: m.capacityHoursPerWeek,
          completionRate:
            assigned.length > 0
              ? Math.round((completed.length / assigned.length) * 100)
              : 0,
        };
      }),
    [members, filteredTasks]
  );

  const overdueTasks = useMemo(
    () => filteredTasks.filter((t) => isTaskOverdue(t)),
    [filteredTasks]
  );

  if (!hasPermission("report:view")) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-bold text-foreground">
          Reports & Analytics
        </h1>
        <AccessDeniedState
          title="Reports Restricted"
          message="Only Workspace Owners and Admins can access workspace-wide analytics and CSV exports."
          requiredRole="ADMIN or OWNER"
        />
      </div>
    );
  }

  const canExport = hasPermission("report:export");

  const handleExportTasksCsv = () => {
    exportRowsToCsv(
      `${activeWorkspace?.slug || "workspace"}-tasks-report.csv`,
      [
        "Code",
        "Title",
        "Project",
        "Status",
        "Priority",
        "Assignee",
        "Due Date",
        "Estimated Hours",
        "Overdue",
      ],
      filteredTasks.map((t) => [
        t.code,
        t.title,
        projects.find((p) => p.id === t.projectId)?.name ?? "",
        t.status,
        t.priority,
        members.find((m) => m.id === t.assigneeId)?.name ?? "Unassigned",
        t.dueDate,
        t.estimatedHours,
        isTaskOverdue(t) ? "Yes" : "No",
      ])
    );
    toast.success("Exported tasks report CSV.");
  };

  const handleExportProductivityCsv = () => {
    exportRowsToCsv(
      `${activeWorkspace?.slug || "workspace"}-team-productivity.csv`,
      [
        "Member",
        "Department",
        "Role",
        "Total Tasks",
        "Completed",
        "Overdue",
        "Completion Rate (%)",
        "Allocated Hours",
        "Weekly Capacity",
      ],
      teamProductivityRows.map((r) => [
        r.name,
        r.department,
        r.role,
        r.totalTasks,
        r.completedCount,
        r.overdueCount,
        r.completionRate,
        r.openHours,
        r.capacityHours,
      ])
    );
    toast.success("Exported team productivity CSV.");
  };

  const completionPct =
    filteredTasks.length > 0
      ? Math.round(
          (filteredTasks.filter((t) => t.status === "COMPLETED").length /
            filteredTasks.length) *
            100
        )
      : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Reports & Analytics
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Portfolio completion, overdue risk, team productivity, and workload
            metrics for {activeWorkspace?.name}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            disabled={!canExport}
            onClick={handleExportProductivityCsv}
          >
            <FileSpreadsheet size={15} />
            Export Team CSV
          </Button>
          <Button disabled={!canExport} onClick={handleExportTasksCsv}>
            <Download size={15} />
            Export Tasks CSV
          </Button>
        </div>
      </div>

      {/* Date Range Filter */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 text-sm">
            <label className="text-xs font-semibold uppercase text-muted-foreground">
              From
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="rounded-lg border border-input bg-background px-2.5 py-1.5 text-sm outline-none"
            />
          </div>
          <div className="flex items-center gap-2 text-sm">
            <label className="text-xs font-semibold uppercase text-muted-foreground">
              To
            </label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="rounded-lg border border-input bg-background px-2.5 py-1.5 text-sm outline-none"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              setStartDate("2026-11-10");
              setEndDate("2026-12-31");
            }}
          >
            Q4 Window
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              setStartDate("2026-08-01");
              setEndDate("2027-03-01");
            }}
          >
            All Active Dates
          </Button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs text-muted-foreground">Tasks in Range</p>
          <p className="mt-2 flex items-center gap-2 text-2xl font-bold">
            <TrendingUp size={18} className="text-blue-600" />
            {filteredTasks.length}
          </p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs text-muted-foreground">Completion Rate</p>
          <p className="mt-2 flex items-center gap-2 text-2xl font-bold text-emerald-600">
            <CheckCircle2 size={18} />
            {completionPct}%
          </p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs text-muted-foreground">Overdue Tasks</p>
          <p className="mt-2 flex items-center gap-2 text-2xl font-bold text-rose-600">
            <AlertTriangle size={18} />
            {overdueTasks.length}
          </p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs text-muted-foreground">Contributors</p>
          <p className="mt-2 flex items-center gap-2 text-2xl font-bold text-violet-600">
            <Users size={18} />
            {members.length}
          </p>
        </div>
      </div>

      {/* Charts */}
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="rounded-xl border border-border bg-card p-5">
          <h2 className="font-semibold text-foreground">
            Project Progress Report
          </h2>
          <p className="mb-4 text-xs text-muted-foreground">
            Completed vs remaining tasks per project in date window
          </p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={projectProgressChart}>
                <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.25} />
                <XAxis dataKey="name" fontSize={12} />
                <YAxis allowDecimals={false} fontSize={12} />
                <Tooltip />
                <Legend />
                <Bar dataKey="completed" name="Completed" stackId="a" fill="#10b981" />
                <Bar dataKey="remaining" name="Remaining" stackId="a" fill="#3b82f6" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card p-5">
          <h2 className="font-semibold text-foreground">
            Task Completion by Priority
          </h2>
          <p className="mb-4 text-xs text-muted-foreground">
            Open vs completed volume across priority tiers
          </p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={taskCompletionByPriority}>
                <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.25} />
                <XAxis dataKey="priority" fontSize={12} />
                <YAxis allowDecimals={false} fontSize={12} />
                <Tooltip />
                <Legend />
                <Bar dataKey="Completed" fill="#10b981" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Open" fill="#f59e0b" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Workload Distribution Chart */}
      <div className="rounded-xl border border-border bg-card p-5">
        <h2 className="font-semibold text-foreground">
          Workload Distribution (Hours vs Capacity)
        </h2>
        <p className="mb-4 text-xs text-muted-foreground">
          Open estimated hours allocated per team member compared to weekly
          capacity
        </p>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={teamProductivityRows}>
              <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.25} />
              <XAxis dataKey="name" fontSize={12} />
              <YAxis fontSize={12} unit="h" />
              <Tooltip />
              <Legend />
              <Bar dataKey="openHours" name="Allocated Hours" fill="#6366f1" />
              <Bar dataKey="capacityHours" name="Weekly Capacity" fill="#cbd5e1" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Team Productivity Table */}
      <div className="overflow-hidden rounded-xl border border-border bg-card">
        <div className="border-b border-border px-5 py-4">
          <h2 className="font-semibold text-foreground">
            Team Productivity Report
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border bg-muted/40 text-xs uppercase text-muted-foreground">
              <tr>
                <th className="px-4 py-3">Member</th>
                <th className="px-4 py-3">Department</th>
                <th className="px-4 py-3">Assigned</th>
                <th className="px-4 py-3">Completed</th>
                <th className="px-4 py-3">Overdue</th>
                <th className="px-4 py-3">Rate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {teamProductivityRows.map((row) => (
                <tr key={row.id}>
                  <td className="px-4 py-3 font-medium">{row.name}</td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {row.department}
                  </td>
                  <td className="px-4 py-3">{row.totalTasks}</td>
                  <td className="px-4 py-3 text-emerald-600 font-medium">
                    {row.completedCount}
                  </td>
                  <td className="px-4 py-3 text-rose-600 font-medium">
                    {row.overdueCount}
                  </td>
                  <td className="px-4 py-3 font-semibold">
                    {row.completionRate}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Overdue Task Report */}
      <div className="overflow-hidden rounded-xl border border-border bg-card">
        <div className="border-b border-border px-5 py-4">
          <h2 className="font-semibold text-foreground">
            Overdue Task Report ({overdueTasks.length})
          </h2>
        </div>
        {overdueTasks.length === 0 ? (
          <p className="p-6 text-center text-sm text-muted-foreground">
            Zero overdue tasks in the selected date window.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border bg-muted/40 text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="px-4 py-3">Key</th>
                  <th className="px-4 py-3">Task</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Priority</th>
                  <th className="px-4 py-3">Assignee</th>
                  <th className="px-4 py-3">Due Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {overdueTasks.map((t) => (
                  <tr key={t.id}>
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-blue-600">
                      {t.code}
                    </td>
                    <td className="px-4 py-3 font-medium">{t.title}</td>
                    <td className="px-4 py-3">
                      <TaskStatusBadge status={t.status} />
                    </td>
                    <td className="px-4 py-3">
                      <PriorityBadge priority={t.priority} />
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {members.find((m) => m.id === t.assigneeId)?.name ??
                        "Unassigned"}
                    </td>
                    <td className="px-4 py-3 font-semibold text-rose-600">
                      {formatDate(t.dueDate)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default Reports;

