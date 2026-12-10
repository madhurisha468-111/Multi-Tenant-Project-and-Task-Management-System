import { useMemo, useState } from "react";
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  ListChecks,
  Plus,
  ShieldAlert,
  Sparkles,
  TrendingUp,
  UserCheck,
} from "lucide-react";
import { toast } from "sonner";
import { useWorkspaceData } from "../hooks/useWorkspaceData";
import { useAppDataStore } from "../stores/appDataStore";
import { usePermissions } from "../features/permissions/hooks/usePermissions";
import { aiMockService } from "../services/aiMockService";
import { Button } from "../components/ui/button";
import { Badge } from "../components/ui/badge";
import { PriorityBadge } from "../components/common/StatusBadges";

type AiTab =
  | "breakdown"
  | "suggestions"
  | "risks"
  | "insights"
  | "assignments";

function AiAssistant() {
  const { workspaceId, projects, tasks, members, currentMember, user } =
    useWorkspaceData();
  const { hasPermission } = usePermissions();
  const createTask = useAppDataStore((s) => s.createTask);
  const updateTask = useAppDataStore((s) => s.updateTask);

  const [activeTab, setActiveTab] = useState<AiTab>("breakdown");
  const [goalInput, setGoalInput] = useState("Multi-Tenant Audit Log Export");
  const [goalContext, setGoalContext] = useState(
    "Allow workspace admins to export compliance activity logs."
  );
  const [selectedProjectId, setSelectedProjectId] = useState(
    projects[0]?.id ?? ""
  );
  const [selectedTaskId, setSelectedTaskId] = useState(tasks[0]?.id ?? "");
  const [breakdownTrigger, setBreakdownTrigger] = useState(0);

  const effectiveProject =
    projects.find((p) => p.id === selectedProjectId) ?? projects[0] ?? null;
  const effectiveTask =
    tasks.find((t) => t.id === selectedTaskId) ?? tasks[0] ?? null;

  const breakdownItems = useMemo(() => {
    void breakdownTrigger;
    return aiMockService.generateTaskBreakdown(goalInput, goalContext);
  }, [goalInput, goalContext, breakdownTrigger]);

  const taskSuggestions = useMemo(
    () =>
      effectiveProject
        ? aiMockService.suggestNextTasks(effectiveProject, tasks)
        : [],
    [effectiveProject, tasks]
  );

  const riskAnalysis = useMemo(
    () =>
      effectiveProject
        ? aiMockService.analyzeProjectRisks(effectiveProject, tasks, members)
        : null,
    [effectiveProject, tasks, members]
  );

  const progressInsights = useMemo(
    () => aiMockService.generateProgressInsights(projects, tasks),
    [projects, tasks]
  );

  const assignmentRecommendations = useMemo(
    () =>
      effectiveTask
        ? aiMockService.suggestAssignees(
            effectiveTask.title,
            effectiveTask.labels,
            members,
            tasks
          )
        : [],
    [effectiveTask, members, tasks]
  );

  const actorName = user?.name || "User";
  const actorId = currentMember?.id || user?.id || "system";

  const handleCreateTaskFromBreakdown = () => {
    if (!effectiveProject) {
      toast.error("Create a project first.");
      return;
    }
    const today = new Date().toISOString().slice(0, 10);
    const due = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
    const totalHours = breakdownItems.reduce(
      (sum, i) => sum + i.estimatedHours,
      0
    );

    const created = createTask(
      {
        workspaceId,
        projectId: effectiveProject.id,
        title: goalInput.trim() || "AI Planned Deliverable",
        description:
          goalContext.trim() || "Generated via Local Mock AI task breakdown.",
        status: "TODO",
        priority: "HIGH",
        assigneeId: currentMember?.id ?? null,
        reporterId: actorId,
        startDate: today,
        dueDate: due,
        labels: ["AI-Planned"],
        estimatedHours: totalHours,
        subtasks: breakdownItems.map((item) => ({
          id: `sub-${crypto.randomUUID().slice(0, 8)}`,
          title: item.title,
          completed: false,
        })),
      },
      actorName,
      actorId,
      user?.id
    );
    toast.success(
      `Created ${created.code} with ${breakdownItems.length} subtasks in ${effectiveProject.name}.`
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight text-foreground">
            <Sparkles className="text-violet-600" size={24} />
            AI Workspace Assistant
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Interactive task breakdown, risk analysis, progress insights, and
            smart assignment recommendations.
          </p>
        </div>

        <Badge variant="purple">
          <Bot size={13} />
          Simulated Local Mock AI
        </Badge>
      </div>

      {/* Explicit Mock Notice */}
      <div className="flex items-start gap-3 rounded-xl border border-violet-200 bg-violet-50/70 p-4 text-sm text-violet-900 dark:border-violet-900 dark:bg-violet-950/30 dark:text-violet-200">
        <Bot className="mt-0.5 h-5 w-5 shrink-0 text-violet-600" />
        <div>
          <p className="font-semibold">{aiMockService.providerLabel}</p>
          <p className="mt-0.5 text-xs opacity-90">
            Responses below are generated deterministically from your live
            workspace projects, tasks, and member capacity data. Ready to wire
            to Spring Boot AI endpoints later.
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-border pb-2">
        {(
          [
            { id: "breakdown", label: "Task Breakdown", icon: ListChecks },
            { id: "suggestions", label: "Task Suggestions", icon: Sparkles },
            { id: "risks", label: "Project Risk Analysis", icon: ShieldAlert },
            { id: "insights", label: "Progress Insights", icon: TrendingUp },
            {
              id: "assignments",
              label: "Suggested Assignments",
              icon: UserCheck,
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
                  ? "bg-violet-50 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
            >
              <Icon size={15} />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tab 1: AI Task Breakdown */}
      {activeTab === "breakdown" && (
        <div className="grid gap-6 lg:grid-cols-5">
          <div className="space-y-4 rounded-xl border border-border bg-card p-5 lg:col-span-2">
            <h2 className="font-semibold text-foreground">
              Describe a Goal or Epic
            </h2>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-muted-foreground">
                Target Project
              </label>
              <select
                value={effectiveProject?.id ?? ""}
                onChange={(e) => setSelectedProjectId(e.target.value)}
                className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none"
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.key} — {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-muted-foreground">
                Feature / Deliverable Title
              </label>
              <input
                value={goalInput}
                onChange={(e) => setGoalInput(e.target.value)}
                className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:border-violet-500"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-muted-foreground">
                Additional Context
              </label>
              <textarea
                rows={3}
                value={goalContext}
                onChange={(e) => setGoalContext(e.target.value)}
                className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:border-violet-500"
              />
            </div>

            <Button
              type="button"
              className="w-full"
              onClick={() => {
                setBreakdownTrigger((n) => n + 1);
                toast.success("Generated mock AI subtask breakdown.");
              }}
            >
              <Sparkles size={15} />
              Generate Breakdown
            </Button>
          </div>

          <div className="space-y-4 rounded-xl border border-border bg-card p-5 lg:col-span-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-semibold text-foreground">
                  Proposed Subtasks ({breakdownItems.length})
                </h2>
                <p className="text-xs text-muted-foreground">
                  Simulated local estimate:{" "}
                  {breakdownItems.reduce((s, i) => s + i.estimatedHours, 0)}h
                  total
                </p>
              </div>
              <Button
                type="button"
                disabled={!hasPermission("task:create") || !effectiveProject}
                onClick={handleCreateTaskFromBreakdown}
              >
                <Plus size={15} />
                Create Task with Subtasks
              </Button>
            </div>

            <div className="space-y-2.5">
              {breakdownItems.map((item, idx) => (
                <div
                  key={item.title}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border p-3"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-violet-100 text-xs font-bold text-violet-700">
                      {idx + 1}
                    </span>
                    <span className="text-sm font-medium">{item.title}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <PriorityBadge priority={item.priority} />
                    <span className="text-xs font-medium text-muted-foreground">
                      {item.estimatedHours}h
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: AI Task Suggestions */}
      {activeTab === "suggestions" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-4">
            <span className="text-sm font-medium">
              Inspecting gaps for project:
            </span>
            <select
              value={effectiveProject?.id ?? ""}
              onChange={(e) => setSelectedProjectId(e.target.value)}
              className="rounded-lg border border-input bg-background px-3 py-1.5 text-sm outline-none"
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.key} — {p.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {taskSuggestions.map((sug) => (
              <div
                key={sug.id}
                className="flex flex-col justify-between rounded-xl border border-border bg-card p-5"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <PriorityBadge priority={sug.priority} />
                    <span className="text-xs text-muted-foreground">
                      ~{sug.estimatedHours}h
                    </span>
                  </div>
                  <h3 className="mt-3 font-semibold text-foreground">
                    {sug.title}
                  </h3>
                  <p className="mt-1.5 text-sm text-muted-foreground">
                    {sug.description}
                  </p>
                  <p className="mt-3 rounded-lg bg-muted/50 p-2.5 text-xs text-muted-foreground">
                    <strong>Mock AI Rationale:</strong> {sug.reason}
                  </p>
                </div>

                <Button
                  type="button"
                  variant="outline"
                  className="mt-4 w-full"
                  disabled={!hasPermission("task:create") || !effectiveProject}
                  onClick={() => {
                    if (!effectiveProject) return;
                    const today = new Date().toISOString().slice(0, 10);
                    const due = new Date(Date.now() + 10 * 86400000)
                      .toISOString()
                      .slice(0, 10);
                    const created = createTask(
                      {
                        workspaceId,
                        projectId: effectiveProject.id,
                        title: sug.title,
                        description: sug.description,
                        status: "TODO",
                        priority: sug.priority,
                        assigneeId: null,
                        reporterId: actorId,
                        startDate: today,
                        dueDate: due,
                        labels: sug.labels,
                        subtasks: [],
                        estimatedHours: sug.estimatedHours,
                      },
                      actorName,
                      actorId
                    );
                    toast.success(`Added ${created.code} to ${effectiveProject.key}`);
                  }}
                >
                  <Plus size={14} /> Add to Backlog
                </Button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 3: Project Risk Analysis */}
      {activeTab === "risks" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-4">
            <span className="text-sm font-medium">Analyze delivery risks for:</span>
            <select
              value={effectiveProject?.id ?? ""}
              onChange={(e) => setSelectedProjectId(e.target.value)}
              className="rounded-lg border border-input bg-background px-3 py-1.5 text-sm outline-none"
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.key} — {p.name}
                </option>
              ))}
            </select>
          </div>

          {riskAnalysis && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-card p-5">
                <div>
                  <div className="flex items-center gap-2.5">
                    <h2 className="text-lg font-bold">
                      {effectiveProject?.name}
                    </h2>
                    <Badge
                      variant={
                        riskAnalysis.overallHealth === "AT_RISK"
                          ? "danger"
                          : riskAnalysis.overallHealth === "WATCH"
                          ? "warning"
                          : "success"
                      }
                    >
                      {riskAnalysis.overallHealth.replace("_", " ")}
                    </Badge>
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {riskAnalysis.summary}
                  </p>
                </div>

                <div className="text-right">
                  <p className="text-xs text-muted-foreground">
                    Simulated Risk Index
                  </p>
                  <p className="text-3xl font-bold">{riskAnalysis.riskScore}/100</p>
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                {riskAnalysis.risks.map((risk) => (
                  <div
                    key={risk.id}
                    className="rounded-xl border border-border bg-card p-4"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        {risk.category}
                      </span>
                      <Badge
                        variant={
                          risk.severity === "HIGH"
                            ? "danger"
                            : risk.severity === "MEDIUM"
                            ? "warning"
                            : "success"
                        }
                      >
                        {risk.severity}
                      </Badge>
                    </div>
                    <h3 className="mt-2 flex items-center gap-2 font-semibold">
                      <AlertTriangle
                        size={15}
                        className={
                          risk.severity === "HIGH"
                            ? "text-rose-600"
                            : "text-amber-500"
                        }
                      />
                      {risk.title}
                    </h3>
                    <p className="mt-1.5 text-sm text-muted-foreground">
                      {risk.impact}
                    </p>
                    <p className="mt-2.5 text-xs font-medium text-emerald-700 dark:text-emerald-300">
                      Mitigation: {risk.mitigation}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Tab 4: Progress Insights */}
      {activeTab === "insights" && (
        <div className="grid gap-4 md:grid-cols-3">
          {progressInsights.map((insight) => (
            <div
              key={insight.id}
              className="rounded-xl border border-border bg-card p-5"
            >
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                {insight.title}
              </p>
              <p className="mt-2 text-2xl font-bold text-blue-600">
                {insight.metric}
              </p>
              <p className="mt-2 text-sm text-muted-foreground">
                {insight.detail}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* Tab 5: Suggested Task Assignments */}
      {activeTab === "assignments" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-4">
            <span className="text-sm font-medium">
              Recommend best assignee for task:
            </span>
            <select
              value={effectiveTask?.id ?? ""}
              onChange={(e) => setSelectedTaskId(e.target.value)}
              className="max-w-md rounded-lg border border-input bg-background px-3 py-1.5 text-sm outline-none"
            >
              {tasks.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.code} — {t.title}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-3">
            {assignmentRecommendations.map((rec) => {
              const isAssigned = effectiveTask?.assigneeId === rec.memberId;
              return (
                <div
                  key={rec.memberId}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-card p-4"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-100 text-xs font-bold text-blue-700">
                      {rec.avatarInitials}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="font-semibold text-foreground">
                          {rec.memberName}
                        </p>
                        <Badge variant="purple">{rec.matchScore}% match</Badge>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {rec.reason}
                      </p>
                    </div>
                  </div>

                  <Button
                    type="button"
                    size="sm"
                    variant={isAssigned ? "outline" : "default"}
                    disabled={!hasPermission("task:assign") || isAssigned || !effectiveTask}
                    onClick={() => {
                      if (!effectiveTask) return;
                      updateTask(
                        effectiveTask.id,
                        { assigneeId: rec.memberId },
                        actorName,
                        actorId
                      );
                      toast.success(
                        `Assigned ${effectiveTask.code} to ${rec.memberName}.`
                      );
                    }}
                  >
                    <CheckCircle2 size={14} />
                    {isAssigned ? "Currently Assigned" : "Assign Member"}
                  </Button>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

export default AiAssistant;

