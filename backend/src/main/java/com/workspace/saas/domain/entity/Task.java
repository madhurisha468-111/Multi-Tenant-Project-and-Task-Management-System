package com.workspace.saas.domain.entity;

import com.workspace.saas.domain.enums.PriorityLevel;
import com.workspace.saas.domain.enums.TaskStatus;
import com.workspace.saas.domain.util.StringListJsonConverter;
import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Convert;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Table;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(
    name = "tasks",
    indexes = {
        @Index(name = "idx_task_workspace", columnList = "workspace_id"),
        @Index(name = "idx_task_project", columnList = "project_id")
    }
)
public class Task {

    @Id
    @Column(length = 64)
    private String id;

    @Column(name = "workspace_id", nullable = false, length = 64)
    private String workspaceId;

    @Column(name = "project_id", nullable = false, length = 64)
    private String projectId;

    @Column(nullable = false, length = 32)
    private String code;

    @Column(nullable = false)
    private String title;

    @Column(nullable = false, length = 4000)
    private String description = "";

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private TaskStatus status = TaskStatus.TODO;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private PriorityLevel priority = PriorityLevel.MEDIUM;

    @Column(name = "assignee_id", length = 64)
    private String assigneeId;

    @Column(name = "reporter_id", nullable = false, length = 64)
    private String reporterId;

    @Column(name = "start_date", nullable = false)
    private String startDate;

    @Column(name = "due_date", nullable = false)
    private String dueDate;

    @Convert(converter = StringListJsonConverter.class)
    @Column(name = "labels_json", nullable = false, length = 2000)
    private List<String> labels = new ArrayList<>();

    @OneToMany(mappedBy = "task", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.EAGER)
    @OrderBy("sortOrder ASC")
    private List<TaskSubtask> subtasks = new ArrayList<>();

    @Column(name = "sort_order", nullable = false)
    private int order = 0;

    @Column(name = "estimated_hours", nullable = false)
    private int estimatedHours = 0;

    @Column(name = "created_at", nullable = false)
    private String createdAt;

    @Column(name = "updated_at", nullable = false)
    private String updatedAt;

    public Task() {}

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getWorkspaceId() { return workspaceId; }
    public void setWorkspaceId(String workspaceId) { this.workspaceId = workspaceId; }

    public String getProjectId() { return projectId; }
    public void setProjectId(String projectId) { this.projectId = projectId; }

    public String getCode() { return code; }
    public void setCode(String code) { this.code = code; }

    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public TaskStatus getStatus() { return status; }
    public void setStatus(TaskStatus status) { this.status = status; }

    public PriorityLevel getPriority() { return priority; }
    public void setPriority(PriorityLevel priority) { this.priority = priority; }

    public String getAssigneeId() { return assigneeId; }
    public void setAssigneeId(String assigneeId) { this.assigneeId = assigneeId; }

    public String getReporterId() { return reporterId; }
    public void setReporterId(String reporterId) { this.reporterId = reporterId; }

    public String getStartDate() { return startDate; }
    public void setStartDate(String startDate) { this.startDate = startDate; }

    public String getDueDate() { return dueDate; }
    public void setDueDate(String dueDate) { this.dueDate = dueDate; }

    public List<String> getLabels() { return labels; }
    public void setLabels(List<String> labels) { this.labels = labels != null ? labels : new ArrayList<>(); }

    public List<TaskSubtask> getSubtasks() { return subtasks; }
    public void setSubtasks(List<TaskSubtask> subtasks) {
        this.subtasks.clear();
        if (subtasks != null) {
            for (int i = 0; i < subtasks.size(); i++) {
                TaskSubtask sub = subtasks.get(i);
                sub.setTask(this);
                sub.setSortOrder(i);
                this.subtasks.add(sub);
            }
        }
    }

    public int getOrder() { return order; }
    public void setOrder(int order) { this.order = order; }

    public int getEstimatedHours() { return estimatedHours; }
    public void setEstimatedHours(int estimatedHours) { this.estimatedHours = estimatedHours; }

    public String getCreatedAt() { return createdAt; }
    public void setCreatedAt(String createdAt) { this.createdAt = createdAt; }

    public String getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(String updatedAt) { this.updatedAt = updatedAt; }
}
