package com.workspace.saas.repository;

import com.workspace.saas.domain.entity.TaskComment;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface TaskCommentRepository extends JpaRepository<TaskComment, String> {
    List<TaskComment> findByWorkspaceIdAndTaskIdOrderByCreatedAtAsc(String workspaceId, String taskId);
    void deleteByTaskId(String taskId);
    void deleteByWorkspaceId(String workspaceId);
}
