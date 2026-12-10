import type { PriorityLevel, Project, Task, TeamMember } from "../types/domain.types";

export interface AiSubtaskBreakdown {
  title: string;
  estimatedHours: number;
  priority: PriorityLevel;
}

export interface AiTaskSuggestion {
  id: string;
  title: string;
  description: string;
  priority: PriorityLevel;
  estimatedHours: number;
  labels: string[];
  reason: string;
}

export interface AiRiskItem {
  id: string;
  severity: "LOW" | "MEDIUM" | "HIGH";
  category: string;
  title: string;
  impact: string;
  mitigation: string;
}

export interface AiAssignmentRecommendation {
  memberId: string;
  memberName: string;
  avatarInitials: string;
  jobTitle: string;
  matchScore: number;
  activeTasksCount: number;
  allocatedHours: number;
  capacityHours: number;
  reason: string;
}

export const aiMockService = {
  providerLabel: "Local Mock AI Engine (Simulated — No external AI connected)",

  generateTaskBreakdown(goalTitle: string, context = ""): AiSubtaskBreakdown[] {
    const clean = goalTitle.trim() || "Feature Implementation";
    const lower = `${clean} ${context}`.toLowerCase();

    if (lower.includes("auth") || lower.includes("sso") || lower.includes("security")) {
      return [
        { title: `Design security contract & threat model for ${clean}`, estimatedHours: 4, priority: "HIGH" },
        { title: "Implement backend token validation and tenant claim extraction", estimatedHours: 6, priority: "CRITICAL" },
        { title: "Build frontend login/callback UI states with validation", estimatedHours: 5, priority: "HIGH" },
        { title: "Write integration & permission boundary tests", estimatedHours: 4, priority: "MEDIUM" },
      ];
    }

    if (lower.includes("billing") || lower.includes("payment") || lower.includes("invoice")) {
      return [
        { title: `Define pricing/proration state rules for ${clean}`, estimatedHours: 3, priority: "HIGH" },
        { title: "Implement idempotent webhook & ledger persistence", estimatedHours: 6, priority: "CRITICAL" },
        { title: "Build responsive checkout & invoice history screens", estimatedHours: 5, priority: "MEDIUM" },
        { title: "Verify edge cases for upgrades, downgrades, and failures", estimatedHours: 4, priority: "HIGH" },
      ];
    }

    return [
      { title: `Scope requirements and acceptance criteria for ${clean}`, estimatedHours: 2, priority: "MEDIUM" },
      { title: `Implement core domain model and API endpoints for ${clean}`, estimatedHours: 6, priority: "HIGH" },
      { title: `Build responsive UI components and form validations`, estimatedHours: 5, priority: "HIGH" },
      { title: `Add unit tests, empty states, and accessibility checks`, estimatedHours: 4, priority: "MEDIUM" },
    ];
  },

  suggestNextTasks(project: Project, existingTasks: Task[]): AiTaskSuggestion[] {
    const projectTasks = existingTasks.filter((t) => t.projectId === project.id);
    const hasTests = projectTasks.some((t) =>
      t.labels.some((l) => l.toLowerCase().includes("qa") || l.toLowerCase().includes("test"))
    );
    const hasDocs = projectTasks.some((t) =>
      t.title.toLowerCase().includes("doc") || t.title.toLowerCase().includes("spec")
    );

    const suggestions: AiTaskSuggestion[] = [
      {
        id: "ai-sug-1",
        title: `Automated regression & edge-case coverage for ${project.key}`,
        description: `Add end-to-end validation covering ${project.name} critical workflows and role boundaries.`,
        priority: "HIGH",
        estimatedHours: 6,
        labels: ["QA", "Automation"],
        reason: hasTests
          ? "Reinforces existing QA coverage prior to deadline."
          : "No dedicated QA/testing task detected in this project yet.",
      },
      {
        id: "ai-sug-2",
        title: `Operational runbook & release checklist for ${project.name}`,
        description:
          "Document rollback steps, telemetry alerts, and tenant migration verification steps.",
        priority: "MEDIUM",
        estimatedHours: 3,
        labels: ["Docs", "Release"],
        reason: hasDocs
          ? "Ensures launch readiness matches technical specification."
          : "Missing operational release documentation before milestone completion.",
      },
      {
        id: "ai-sug-3",
        title: `Performance & query profiling pass for ${project.key}`,
        description:
          "Measure p95 latency and verify tenant-scoped indexes under peak workspace load.",
        priority: "MEDIUM",
        estimatedHours: 5,
        labels: ["Performance", "Backend"],
        reason: `Deadline (${project.deadline}) is approaching; early profiling avoids launch bottlenecks.`,
      },
    ];

    return suggestions;
  },

  analyzeProjectRisks(
    project: Project,
    tasks: Task[],
    members: TeamMember[]
  ): {
    riskScore: number;
    overallHealth: "HEALTHY" | "WATCH" | "AT_RISK";
    summary: string;
    risks: AiRiskItem[];
  } {
    const today = new Date().toISOString().slice(0, 10);
    const projectTasks = tasks.filter((t) => t.projectId === project.id);
    const openTasks = projectTasks.filter((t) => t.status !== "COMPLETED");
    const overdueTasks = openTasks.filter((t) => t.dueDate < today);
    const unassignedTasks = openTasks.filter((t) => !t.assigneeId);
    const criticalOpen = openTasks.filter((t) => t.priority === "CRITICAL");

    const risks: AiRiskItem[] = [];

    if (overdueTasks.length > 0) {
      risks.push({
        id: "risk-overdue",
        severity: overdueTasks.length >= 2 ? "HIGH" : "MEDIUM",
        category: "Schedule Slip",
        title: `${overdueTasks.length} overdue task${overdueTasks.length > 1 ? "s" : ""} impacting milestone`,
        impact: `Tasks (${overdueTasks.map((t) => t.code).join(", ")}) have passed their target due date.`,
        mitigation: "Re-prioritize overdue items in today's standup or redistribute workload.",
      });
    }

    if (unassignedTasks.length > 0) {
      risks.push({
        id: "risk-unassigned",
        severity: "MEDIUM",
        category: "Ownership Gap",
        title: `${unassignedTasks.length} open task${unassignedTasks.length > 1 ? "s lack" : " lacks"} an assignee`,
        impact: "Unowned tasks stall in To Do and skew sprint velocity forecasts.",
        mitigation: "Use Suggested Task Assignments to allocate available capacity.",
      });
    }

    if (criticalOpen.length > 0) {
      risks.push({
        id: "risk-critical",
        severity: "HIGH",
        category: "Critical Path",
        title: `${criticalOpen.length} critical-priority item${criticalOpen.length > 1 ? "s" : ""} still open`,
        impact: "Blockers on critical tasks directly jeopardize the project deadline.",
        mitigation: "Assign peer reviewer early and break down remaining subtasks.",
      });
    }

    if (members.length <= 2 && openTasks.length >= 4) {
      risks.push({
        id: "risk-capacity",
        severity: "MEDIUM",
        category: "Team Bandwidth",
        title: "Concentrated workload across small roster",
        impact: "High bus factor if a key contributor becomes unavailable.",
        mitigation: "Cross-assign code reviews or invite an additional workspace member.",
      });
    }

    if (risks.length === 0) {
      risks.push({
        id: "risk-clear",
        severity: "LOW",
        category: "On Track",
        title: "No critical delivery blockers detected",
        impact: "All open tasks are owned and tracking within target schedule.",
        mitigation: "Continue current cadence and monitor In Review queue.",
      });
    }

    const rawScore = Math.min(
      95,
      overdueTasks.length * 25 + unassignedTasks.length * 15 + criticalOpen.length * 18 + (openTasks.length > 5 ? 10 : 0)
    );
    const riskScore = Math.max(12, rawScore);
    const overallHealth =
      riskScore >= 60 ? "AT_RISK" : riskScore >= 35 ? "WATCH" : "HEALTHY";

    return {
      riskScore,
      overallHealth,
      summary:
        overallHealth === "AT_RISK"
          ? `${project.name} shows elevated delivery risk due to ${overdueTasks.length} overdue and ${criticalOpen.length} critical open tasks.`
          : overallHealth === "WATCH"
          ? `${project.name} is progressing steadily with minor schedule/ownership items to tighten.`
          : `${project.name} is on track with balanced ownership and healthy completion momentum.`,
      risks,
    };
  },

  generateProgressInsights(projects: Project[], tasks: Task[]) {
    const total = tasks.length;
    const completed = tasks.filter((t) => t.status === "COMPLETED").length;
    const inReview = tasks.filter((t) => t.status === "IN_REVIEW").length;
    const inProgress = tasks.filter((t) => t.status === "IN_PROGRESS").length;
    const rate = total > 0 ? Math.round((completed / total) * 100) : 0;

    return [
      {
        id: "ins-1",
        title: "Workspace Completion Velocity",
        metric: `${rate}% completed`,
        detail: `${completed} of ${total} tasks are finished, with ${inReview} queued in review for quick wins.`,
      },
      {
        id: "ins-2",
        title: "Active Work-in-Progress (WIP)",
        metric: `${inProgress} active tasks`,
        detail:
          inProgress > 6
            ? "WIP is slightly elevated; closing In Review tasks first will accelerate throughput."
            : "Healthy WIP ratio allows contributors to focus without context-switching.",
      },
      {
        id: "ins-3",
        title: "Portfolio Balance",
        metric: `${projects.filter((p) => p.status === "ACTIVE").length} active projects`,
        detail:
          projects.length > 0
            ? "Critical-priority projects account for the largest share of near-term milestones."
            : "Create a project to begin tracking portfolio health insights.",
      },
    ];
  },

  suggestAssignees(
    taskTitle: string,
    labels: string[],
    members: TeamMember[],
    tasks: Task[]
  ): AiAssignmentRecommendation[] {
    const keywords = `${taskTitle} ${labels.join(" ")}`.toLowerCase();

    return members
      .filter((m) => m.status === "ACTIVE")
      .map((member) => {
        const memberTasks = tasks.filter(
          (t) => t.assigneeId === member.id && t.status !== "COMPLETED"
        );
        const allocatedHours = memberTasks.reduce(
          (sum, t) => sum + (t.estimatedHours || 6),
          0
        );
        const utilization = allocatedHours / Math.max(1, member.capacityHoursPerWeek);

        let skillBonus = 15;
        const profile = `${member.jobTitle} ${member.department}`.toLowerCase();
        if (
          (keywords.includes("ui") || keywords.includes("ux") || keywords.includes("design") || keywords.includes("frontend")) &&
          (profile.includes("front") || profile.includes("design"))
        ) {
          skillBonus = 38;
        } else if (
          (keywords.includes("api") || keywords.includes("backend") || keywords.includes("webhook") || keywords.includes("database") || keywords.includes("security")) &&
          (profile.includes("back") || profile.includes("architect") || profile.includes("security") || profile.includes("data"))
        ) {
          skillBonus = 38;
        } else if (
          (keywords.includes("qa") || keywords.includes("test") || keywords.includes("playwright")) &&
          profile.includes("qa")
        ) {
          skillBonus = 40;
        }

        const availabilityScore = Math.max(10, Math.round((1 - Math.min(0.9, utilization)) * 55));
        const matchScore = Math.min(98, availabilityScore + skillBonus);

        return {
          memberId: member.id,
          memberName: member.name,
          avatarInitials: member.avatarInitials,
          jobTitle: member.jobTitle,
          matchScore,
          activeTasksCount: memberTasks.length,
          allocatedHours,
          capacityHours: member.capacityHoursPerWeek,
          reason: `${member.jobTitle} • ${allocatedHours}h/${member.capacityHoursPerWeek}h weekly load (${memberTasks.length} open tasks)`,
        };
      })
      .sort((a, b) => b.matchScore - a.matchScore);
  },
};

