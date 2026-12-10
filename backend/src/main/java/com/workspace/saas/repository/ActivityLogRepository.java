package com.workspace.saas.repository;

import com.workspace.saas.domain.entity.ActivityLog;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ActivityLogRepository extends JpaRepository<ActivityLog, String> {
    List<ActivityLog> findByWorkspaceIdOrderByCreatedAtDesc(String workspaceId);
    void deleteByWorkspaceId(String workspaceId);
}
