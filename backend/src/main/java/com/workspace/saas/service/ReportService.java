package com.workspace.saas.service;

import com.workspace.saas.domain.entity.Project;
import com.workspace.saas.domain.entity.Task;
import com.workspace.saas.domain.entity.TeamMember;
import com.workspace.saas.domain.enums.Permission;
import com.workspace.saas.domain.enums.PriorityLevel;
import com.workspace.saas.domain.enums.ProjectStatus;
import com.workspace.saas.domain.enums.TaskStatus;
import com.workspace.saas.dto.BillingAndAnalyticsDtos.MemberWorkloadDto;
import com.workspace.saas.dto.BillingAndAnalyticsDtos.WorkspaceReportDto;
import com.workspace.saas.repository.ProjectRepository;
import com.workspace.saas.repository.TaskRepository;
import com.workspace.saas.repository.TeamMemberRepository;
import com.workspace.saas.security.TenantSecurityService;
import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ReportService {

    private final ProjectRepository projectRepo;
    private final TaskRepository taskRepo;
    private final TeamMemberRepository memberRepo;
    private final TenantSecurityService tenantSecurity;

    public ReportService(
            ProjectRepository projectRepo,
            TaskRepository taskRepo,
            TeamMemberRepository memberRepo,
            TenantSecurityService tenantSecurity) {
        this.projectRepo = projectRepo;
        this.taskRepo = taskRepo;
        this.memberRepo = memberRepo;
        this.tenantSecurity = tenantSecurity;
    }

    @Transactional(readOnly = true)
    public WorkspaceReportDto getWorkspaceReport(String workspaceId) {
        tenantSecurity.requirePermission(workspaceId, Permission.REPORT_VIEW);
        List<Project> projects = projectRepo.findByWorkspaceIdOrderByCreatedAtDesc(workspaceId);
        List<Task> tasks = taskRepo.findByWorkspaceIdOrderByOrderAscCreatedAtDesc(workspaceId);
        List<TeamMember> members = memberRepo.findByWorkspaceIdOrderByJoinedAtAsc(workspaceId);

        String today = LocalDate.now().toString();
        long completedTasks = tasks.stream().filter(t -> t.getStatus() == TaskStatus.COMPLETED).count();
        long overdueTasks = tasks.stream()
                .filter(t -> t.getStatus() != TaskStatus.COMPLETED && t.getDueDate().compareTo(today) < 0)
                .count();
        int completionRate = tasks.isEmpty() ? 0 : (int) Math.round((completedTasks * 100.0) / tasks.size());

        Map<String, Long> tasksByStatus = new LinkedHashMap<>();
        for (TaskStatus status : TaskStatus.values()) {
            tasksByStatus.put(status.name(), tasks.stream().filter(t -> t.getStatus() == status).count());
        }

        Map<String, Long> tasksByPriority = new LinkedHashMap<>();
        for (PriorityLevel priority : PriorityLevel.values()) {
            tasksByPriority.put(priority.name(), tasks.stream().filter(t -> t.getPriority() == priority).count());
        }

        Map<String, Long> projectsByStatus = new LinkedHashMap<>();
        for (ProjectStatus status : ProjectStatus.values()) {
            projectsByStatus.put(status.name(), projects.stream().filter(p -> p.getStatus() == status).count());
        }

        List<MemberWorkloadDto> workloads = members.stream()
                .map(m -> {
                    List<Task> assigned = tasks.stream().filter(t -> m.getId().equals(t.getAssigneeId())).toList();
                    long open = assigned.stream().filter(t -> t.getStatus() != TaskStatus.COMPLETED).count();
                    long done = assigned.stream().filter(t -> t.getStatus() == TaskStatus.COMPLETED).count();
                    int hours = assigned.stream()
                            .filter(t -> t.getStatus() != TaskStatus.COMPLETED)
                            .mapToInt(Task::getEstimatedHours)
                            .sum();
                    return new MemberWorkloadDto(
                            m.getId(),
                            m.getName(),
                            m.getDepartment(),
                            open,
                            done,
                            hours,
                            m.getCapacityHoursPerWeek()
                    );
                })
                .toList();

        return new WorkspaceReportDto(
                projects.size(),
                tasks.size(),
                completedTasks,
                overdueTasks,
                completionRate,
                tasksByStatus,
                tasksByPriority,
                projectsByStatus,
                workloads
        );
    }

    @Transactional(readOnly = true)
    public String exportTasksCsv(String workspaceId) {
        tenantSecurity.requirePermission(workspaceId, Permission.REPORT_EXPORT);
        List<Task> tasks = taskRepo.findByWorkspaceIdOrderByOrderAscCreatedAtDesc(workspaceId);
        StringBuilder sb = new StringBuilder("Code,Title,Status,Priority,DueDate,EstimatedHours\n");
        for (Task t : tasks) {
            sb.append(csv(t.getCode())).append(',')
                    .append(csv(t.getTitle())).append(',')
                    .append(t.getStatus()).append(',')
                    .append(t.getPriority()).append(',')
                    .append(csv(t.getDueDate())).append(',')
                    .append(t.getEstimatedHours()).append('\n');
        }
        return sb.toString();
    }

    private String csv(String value) {
        if (value == null) return "\"\"";
        return "\"" + value.replace("\"", "\"\"") + "\"";
    }
}
