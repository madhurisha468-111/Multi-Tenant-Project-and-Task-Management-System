package com.workspace.saas.service;

import com.workspace.saas.domain.entity.Project;
import com.workspace.saas.domain.entity.Task;
import com.workspace.saas.domain.entity.TeamMember;
import com.workspace.saas.domain.enums.MemberStatus;
import com.workspace.saas.domain.enums.Permission;
import com.workspace.saas.domain.enums.PriorityLevel;
import com.workspace.saas.domain.enums.ProjectStatus;
import com.workspace.saas.domain.enums.TaskStatus;
import com.workspace.saas.dto.BillingAndAnalyticsDtos.AiAssignmentRecommendationDto;
import com.workspace.saas.dto.BillingAndAnalyticsDtos.AiProgressInsightDto;
import com.workspace.saas.dto.BillingAndAnalyticsDtos.AiRiskAnalysisDto;
import com.workspace.saas.dto.BillingAndAnalyticsDtos.AiRiskItemDto;
import com.workspace.saas.dto.BillingAndAnalyticsDtos.AiSubtaskBreakdownDto;
import com.workspace.saas.dto.BillingAndAnalyticsDtos.AiTaskSuggestionDto;
import com.workspace.saas.exception.ResourceNotFoundException;
import com.workspace.saas.repository.ProjectRepository;
import com.workspace.saas.repository.TaskRepository;
import com.workspace.saas.repository.TeamMemberRepository;
import com.workspace.saas.security.TenantSecurityService;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AiAssistantService {

    private final ProjectRepository projectRepo;
    private final TaskRepository taskRepo;
    private final TeamMemberRepository memberRepo;
    private final TenantSecurityService tenantSecurity;

    public AiAssistantService(
            ProjectRepository projectRepo,
            TaskRepository taskRepo,
            TeamMemberRepository memberRepo,
            TenantSecurityService tenantSecurity) {
        this.projectRepo = projectRepo;
        this.taskRepo = taskRepo;
        this.memberRepo = memberRepo;
        this.tenantSecurity = tenantSecurity;
    }

    public List<AiSubtaskBreakdownDto> generateTaskBreakdown(String workspaceId, String goalTitle, String context) {
        tenantSecurity.requirePermission(workspaceId, Permission.AI_USE);
        String clean = (goalTitle != null && !goalTitle.isBlank()) ? goalTitle.trim() : "Feature Implementation";
        String lower = (clean + " " + (context != null ? context : "")).toLowerCase(Locale.ROOT);

        if (lower.contains("auth") || lower.contains("sso") || lower.contains("security")) {
            return List.of(
                    new AiSubtaskBreakdownDto("Design security contract & threat model for " + clean, 4, PriorityLevel.HIGH),
                    new AiSubtaskBreakdownDto("Implement backend token validation and tenant claim extraction", 6, PriorityLevel.CRITICAL),
                    new AiSubtaskBreakdownDto("Build frontend login/callback UI states with validation", 5, PriorityLevel.HIGH),
                    new AiSubtaskBreakdownDto("Write integration & permission boundary tests", 4, PriorityLevel.MEDIUM)
            );
        }

        if (lower.contains("billing") || lower.contains("payment") || lower.contains("invoice")) {
            return List.of(
                    new AiSubtaskBreakdownDto("Define pricing/proration state rules for " + clean, 3, PriorityLevel.HIGH),
                    new AiSubtaskBreakdownDto("Implement idempotent webhook & ledger persistence", 6, PriorityLevel.CRITICAL),
                    new AiSubtaskBreakdownDto("Build responsive checkout & invoice history screens", 5, PriorityLevel.MEDIUM),
                    new AiSubtaskBreakdownDto("Verify edge cases for upgrades, downgrades, and failures", 4, PriorityLevel.HIGH)
            );
        }

        return List.of(
                new AiSubtaskBreakdownDto("Scope requirements and acceptance criteria for " + clean, 2, PriorityLevel.MEDIUM),
                new AiSubtaskBreakdownDto("Implement core domain model and API endpoints for " + clean, 6, PriorityLevel.HIGH),
                new AiSubtaskBreakdownDto("Build responsive UI components and form validations", 5, PriorityLevel.HIGH),
                new AiSubtaskBreakdownDto("Add unit tests, empty states, and accessibility checks", 4, PriorityLevel.MEDIUM)
        );
    }

    @Transactional(readOnly = true)
    public List<AiTaskSuggestionDto> suggestNextTasks(String workspaceId, String projectId) {
        tenantSecurity.requirePermission(workspaceId, Permission.AI_USE);
        Project project = projectRepo.findByIdAndWorkspaceId(projectId, workspaceId)
                .orElseThrow(() -> new ResourceNotFoundException("Project not found."));
        List<Task> projectTasks = taskRepo.findByWorkspaceIdAndProjectIdOrderByOrderAscCreatedAtDesc(workspaceId, projectId);

        boolean hasTests = projectTasks.stream().anyMatch(t -> t.getLabels().stream()
                .anyMatch(l -> l.toLowerCase(Locale.ROOT).contains("qa") || l.toLowerCase(Locale.ROOT).contains("test")));
        boolean hasDocs = projectTasks.stream().anyMatch(t ->
                t.getTitle().toLowerCase(Locale.ROOT).contains("doc") || t.getTitle().toLowerCase(Locale.ROOT).contains("spec"));

        return List.of(
                new AiTaskSuggestionDto(
                        "ai-sug-1",
                        "Automated regression & edge-case coverage for " + project.getKey(),
                        "Add end-to-end validation covering " + project.getName() + " critical workflows and role boundaries.",
                        PriorityLevel.HIGH,
                        6,
                        List.of("QA", "Automation"),
                        hasTests ? "Reinforces existing QA coverage prior to deadline."
                                : "No dedicated QA/testing task detected in this project yet."
                ),
                new AiTaskSuggestionDto(
                        "ai-sug-2",
                        "Operational runbook & release checklist for " + project.getName(),
                        "Document rollback steps, telemetry alerts, and tenant migration verification steps.",
                        PriorityLevel.MEDIUM,
                        3,
                        List.of("Docs", "Release"),
                        hasDocs ? "Ensures launch readiness matches technical specification."
                                : "Missing operational release documentation before milestone completion."
                ),
                new AiTaskSuggestionDto(
                        "ai-sug-3",
                        "Performance & query profiling pass for " + project.getKey(),
                        "Measure p95 latency and verify tenant-scoped indexes under peak workspace load.",
                        PriorityLevel.MEDIUM,
                        5,
                        List.of("Performance", "Backend"),
                        "Deadline (" + project.getDeadline() + ") is approaching; early profiling avoids launch bottlenecks."
                )
        );
    }

    @Transactional(readOnly = true)
    public AiRiskAnalysisDto analyzeProjectRisks(String workspaceId, String projectId) {
        tenantSecurity.requirePermission(workspaceId, Permission.AI_USE);
        Project project = projectRepo.findByIdAndWorkspaceId(projectId, workspaceId)
                .orElseThrow(() -> new ResourceNotFoundException("Project not found."));
        List<Task> projectTasks = taskRepo.findByWorkspaceIdAndProjectIdOrderByOrderAscCreatedAtDesc(workspaceId, projectId);
        List<TeamMember> members = memberRepo.findByWorkspaceIdOrderByJoinedAtAsc(workspaceId);

        String today = LocalDate.now().toString();
        List<Task> openTasks = projectTasks.stream().filter(t -> t.getStatus() != TaskStatus.COMPLETED).toList();
        List<Task> overdueTasks = openTasks.stream().filter(t -> t.getDueDate().compareTo(today) < 0).toList();
        List<Task> unassignedTasks = openTasks.stream().filter(t -> t.getAssigneeId() == null).toList();
        List<Task> criticalOpen = openTasks.stream().filter(t -> t.getPriority() == PriorityLevel.CRITICAL).toList();

        List<AiRiskItemDto> risks = new ArrayList<>();
        if (!overdueTasks.isEmpty()) {
            String codes = overdueTasks.stream().map(Task::getCode).collect(Collectors.joining(", "));
            risks.add(new AiRiskItemDto(
                    "risk-overdue",
                    overdueTasks.size() >= 2 ? "HIGH" : "MEDIUM",
                    "Schedule Slip",
                    overdueTasks.size() + " overdue task" + (overdueTasks.size() > 1 ? "s" : "") + " impacting milestone",
                    "Tasks (" + codes + ") have passed their target due date.",
                    "Re-prioritize overdue items in today's standup or redistribute workload."
            ));
        }

        if (!unassignedTasks.isEmpty()) {
            risks.add(new AiRiskItemDto(
                    "risk-unassigned",
                    "MEDIUM",
                    "Ownership Gap",
                    unassignedTasks.size() + " open task" + (unassignedTasks.size() > 1 ? "s lack" : " lacks") + " an assignee",
                    "Unowned tasks stall in To Do and skew sprint velocity forecasts.",
                    "Use Suggested Task Assignments to allocate available capacity."
            ));
        }

        if (!criticalOpen.isEmpty()) {
            risks.add(new AiRiskItemDto(
                    "risk-critical",
                    "HIGH",
                    "Critical Path",
                    criticalOpen.size() + " critical-priority item" + (criticalOpen.size() > 1 ? "s" : "") + " still open",
                    "Blockers on critical tasks directly jeopardize the project deadline.",
                    "Assign peer reviewer early and break down remaining subtasks."
            ));
        }

        if (members.size() <= 2 && openTasks.size() >= 4) {
            risks.add(new AiRiskItemDto(
                    "risk-capacity",
                    "MEDIUM",
                    "Team Bandwidth",
                    "Concentrated workload across small roster",
                    "High bus factor if a key contributor becomes unavailable.",
                    "Cross-assign code reviews or invite an additional workspace member."
            ));
        }

        if (risks.isEmpty()) {
            risks.add(new AiRiskItemDto(
                    "risk-clear",
                    "LOW",
                    "On Track",
                    "No critical delivery blockers detected",
                    "All open tasks are owned and tracking within target schedule.",
                    "Continue current cadence and monitor In Review queue."
            ));
        }

        int rawScore = Math.min(95,
                overdueTasks.size() * 25 + unassignedTasks.size() * 15 + criticalOpen.size() * 18 + (openTasks.size() > 5 ? 10 : 0));
        int riskScore = Math.max(12, rawScore);
        String health = riskScore >= 60 ? "AT_RISK" : (riskScore >= 35 ? "WATCH" : "HEALTHY");
        String summary = switch (health) {
            case "AT_RISK" -> project.getName() + " shows elevated delivery risk due to "
                    + overdueTasks.size() + " overdue and " + criticalOpen.size() + " critical open tasks.";
            case "WATCH" -> project.getName() + " is progressing steadily with minor schedule/ownership items to tighten.";
            default -> project.getName() + " is on track with balanced ownership and healthy completion momentum.";
        };

        return new AiRiskAnalysisDto(riskScore, health, summary, risks);
    }

    @Transactional(readOnly = true)
    public List<AiProgressInsightDto> generateProgressInsights(String workspaceId) {
        tenantSecurity.requirePermission(workspaceId, Permission.AI_USE);
        List<Project> projects = projectRepo.findByWorkspaceIdOrderByCreatedAtDesc(workspaceId);
        List<Task> tasks = taskRepo.findByWorkspaceIdOrderByOrderAscCreatedAtDesc(workspaceId);

        int total = tasks.size();
        long completed = tasks.stream().filter(t -> t.getStatus() == TaskStatus.COMPLETED).count();
        long inReview = tasks.stream().filter(t -> t.getStatus() == TaskStatus.IN_REVIEW).count();
        long inProgress = tasks.stream().filter(t -> t.getStatus() == TaskStatus.IN_PROGRESS).count();
        long activeProjects = projects.stream().filter(p -> p.getStatus() == ProjectStatus.ACTIVE).count();
        int rate = total > 0 ? (int) Math.round((completed * 100.0) / total) : 0;

        return List.of(
                new AiProgressInsightDto(
                        "ins-1",
                        "Workspace Completion Velocity",
                        rate + "% completed",
                        completed + " of " + total + " tasks are finished, with " + inReview + " queued in review for quick wins."
                ),
                new AiProgressInsightDto(
                        "ins-2",
                        "Active Work-in-Progress (WIP)",
                        inProgress + " active tasks",
                        inProgress > 6
                                ? "WIP is slightly elevated; closing In Review tasks first will accelerate throughput."
                                : "Healthy WIP ratio allows contributors to focus without context-switching."
                ),
                new AiProgressInsightDto(
                        "ins-3",
                        "Portfolio Balance",
                        activeProjects + " active projects",
                        !projects.isEmpty()
                                ? "Critical-priority projects account for the largest share of near-term milestones."
                                : "Create a project to begin tracking portfolio health insights."
                )
        );
    }

    @Transactional(readOnly = true)
    public List<AiAssignmentRecommendationDto> suggestAssignees(
            String workspaceId,
            String taskTitle,
            List<String> labels) {
        tenantSecurity.requirePermission(workspaceId, Permission.AI_USE);
        List<TeamMember> members = memberRepo.findByWorkspaceIdOrderByJoinedAtAsc(workspaceId);
        List<Task> tasks = taskRepo.findByWorkspaceIdOrderByOrderAscCreatedAtDesc(workspaceId);

        String keywords = (taskTitle + " " + (labels != null ? String.join(" ", labels) : "")).toLowerCase(Locale.ROOT);

        return members.stream()
                .filter(m -> m.getStatus() == MemberStatus.ACTIVE)
                .map(member -> {
                    List<Task> memberTasks = tasks.stream()
                            .filter(t -> member.getId().equals(t.getAssigneeId()) && t.getStatus() != TaskStatus.COMPLETED)
                            .toList();
                    int allocatedHours = memberTasks.stream()
                            .mapToInt(t -> t.getEstimatedHours() > 0 ? t.getEstimatedHours() : 6)
                            .sum();
                    double utilization = allocatedHours / (double) Math.max(1, member.getCapacityHoursPerWeek());

                    int skillBonus = 15;
                    String profile = (member.getJobTitle() + " " + member.getDepartment()).toLowerCase(Locale.ROOT);
                    if ((keywords.contains("ui") || keywords.contains("ux") || keywords.contains("design") || keywords.contains("frontend"))
                            && (profile.contains("front") || profile.contains("design"))) {
                        skillBonus = 38;
                    } else if ((keywords.contains("api") || keywords.contains("backend") || keywords.contains("webhook")
                            || keywords.contains("database") || keywords.contains("security"))
                            && (profile.contains("back") || profile.contains("architect") || profile.contains("security") || profile.contains("data"))) {
                        skillBonus = 38;
                    } else if ((keywords.contains("qa") || keywords.contains("test") || keywords.contains("playwright"))
                            && profile.contains("qa")) {
                        skillBonus = 40;
                    }

                    int availabilityScore = Math.max(10, (int) Math.round((1.0 - Math.min(0.9, utilization)) * 55));
                    int matchScore = Math.min(98, availabilityScore + skillBonus);

                    return new AiAssignmentRecommendationDto(
                            member.getId(),
                            member.getName(),
                            member.getAvatarInitials(),
                            member.getJobTitle(),
                            matchScore,
                            memberTasks.size(),
                            allocatedHours,
                            member.getCapacityHoursPerWeek(),
                            member.getJobTitle() + " • " + allocatedHours + "h/" + member.getCapacityHoursPerWeek()
                                    + "h weekly load (" + memberTasks.size() + " open tasks)"
                    );
                })
                .sorted(Comparator.comparingInt(AiAssignmentRecommendationDto::matchScore).reversed())
                .toList();
    }
}
