package com.workspace.saas.repository;

import com.workspace.saas.domain.entity.AppNotification;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AppNotificationRepository extends JpaRepository<AppNotification, String> {
    List<AppNotification> findByWorkspaceIdAndUserIdOrderByCreatedAtDesc(String workspaceId, String userId);
    Optional<AppNotification> findByIdAndWorkspaceIdAndUserId(String id, String workspaceId, String userId);
    void deleteByWorkspaceId(String workspaceId);
}
