package com.workspace.saas.repository;

import com.workspace.saas.domain.entity.Task;
import com.workspace.saas.domain.enums.TaskStatus;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface TaskRepository extends JpaRepository<Task, String> {
    List<Task> findByWorkspaceIdOrderByOrderAscCreatedAtDesc(String workspaceId);
    List<Task> findByWorkspaceIdAndProjectIdOrderByOrderAscCreatedAtDesc(String workspaceId, String projectId);
    Optional<Task> findByIdAndWorkspaceId(String id, String workspaceId);
    long countByProjectId(String projectId);
    long countByWorkspaceIdAndStatus(String workspaceId, TaskStatus status);
    void deleteByProjectId(String projectId);
    void deleteByWorkspaceId(String workspaceId);
}
