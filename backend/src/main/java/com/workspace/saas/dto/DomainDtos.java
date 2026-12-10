package com.workspace.saas.dto;

import com.workspace.saas.domain.enums.MemberStatus;
import com.workspace.saas.domain.enums.PriorityLevel;
import com.workspace.saas.domain.enums.ProjectStatus;
import com.workspace.saas.domain.enums.TaskStatus;
import com.workspace.saas.domain.enums.WorkspaceRole;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.util.List;

public final class DomainDtos {

    private DomainDtos() {}

    public record CreateProjectRequest(
            @NotBlank String key,
            @NotBlank String name,
            String description,
            ProjectStatus status,
            PriorityLevel priority,
            String startDate,
            String deadline,
            String managerId,
            List<String> memberIds,
            List<String> tags
    ) {}

    public record UpdateProjectRequest(
            String key,
            String name,
            String description,
            ProjectStatus status,
            PriorityLevel priority,
            String startDate,
            String deadline,
            String managerId,
            List<String> memberIds,
            List<String> tags
    ) {}

    public record SubtaskDto(
            String id,
            @NotBlank String title,
            boolean completed
    ) {}

    public record CreateTaskRequest(
            @NotBlank String projectId,
            @NotBlank String title,
            String description,
            TaskStatus status,
            PriorityLevel priority,
            String assigneeId,
            String reporterId,
            String startDate,
            String dueDate,
            List<String> labels,
            List<SubtaskDto> subtasks,
            Integer estimatedHours,
            String notifyUserId
    ) {}

    public record UpdateTaskRequest(
            String projectId,
            String title,
            String description,
            TaskStatus status,
            PriorityLevel priority,
            String assigneeId,
            boolean clearAssignee,
            String startDate,
            String dueDate,
            List<String> labels,
            List<SubtaskDto> subtasks,
            Integer estimatedHours,
            Integer order
    ) {}

    public record MoveTaskRequest(
            @NotNull TaskStatus status,
            @Min(0) int order
    ) {}

    public record CreateCommentRequest(
            @NotBlank String content
    ) {}

    public record CreateDiscussionRequest(
            @NotBlank String title,
            @NotBlank String content
    ) {}

    public record CreateReplyRequest(
            @NotBlank String content
    ) {}

    public record InviteMemberRequest(
            @NotBlank String name,
            @NotBlank @Email String email,
            @NotBlank String jobTitle,
            @NotBlank String department,
            @NotNull WorkspaceRole role,
            @Min(1) @Max(80) Integer capacityHoursPerWeek
    ) {}

    public record UpdateMemberRequest(
            String name,
            String jobTitle,
            String department,
            WorkspaceRole role,
            MemberStatus status,
            @Min(1) @Max(80) Integer capacityHoursPerWeek
    ) {}

    public record CreateNotificationRequest(
            String userId,
            @NotBlank String title,
            @NotBlank String message,
            com.workspace.saas.domain.enums.NotificationType type,
            String link
    ) {}
}
