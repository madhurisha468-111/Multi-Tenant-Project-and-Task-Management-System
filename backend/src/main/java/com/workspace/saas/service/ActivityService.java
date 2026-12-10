package com.workspace.saas.service;

import com.workspace.saas.domain.entity.ActivityLog;
import com.workspace.saas.domain.enums.ActivityEntityType;
import com.workspace.saas.domain.enums.Permission;
import com.workspace.saas.domain.util.IdGenerator;
import com.workspace.saas.repository.ActivityLogRepository;
import com.workspace.saas.security.TenantSecurityService;
import java.time.Instant;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ActivityService {

    private final ActivityLogRepository activityRepo;
    private final TenantSecurityService tenantSecurity;

    public ActivityService(ActivityLogRepository activityRepo, TenantSecurityService tenantSecurity) {
        this.activityRepo = activityRepo;
        this.tenantSecurity = tenantSecurity;
    }

    @Transactional
    public ActivityLog log(
            String workspaceId,
            ActivityEntityType entityType,
            String entityId,
            String entityTitle,
            String action,
            String actorId,
            String actorName,
            String details) {
        ActivityLog log = new ActivityLog();
        log.setId(IdGenerator.nextId("act"));
        log.setWorkspaceId(workspaceId);
        log.setEntityType(entityType);
        log.setEntityId(entityId);
        log.setEntityTitle(entityTitle);
        log.setAction(action);
        log.setActorId(actorId);
        log.setActorName(actorName);
        log.setDetails(details != null ? details : "");
        log.setCreatedAt(Instant.now().toString());
        return activityRepo.save(log);
    }

    @Transactional(readOnly = true)
    public List<ActivityLog> listActivities(String workspaceId, ActivityEntityType entityType, String entityId) {
        tenantSecurity.requirePermission(workspaceId, Permission.WORKSPACE_VIEW);
        return activityRepo.findByWorkspaceIdOrderByCreatedAtDesc(workspaceId).stream()
                .filter(a -> entityType == null || a.getEntityType() == entityType)
                .filter(a -> entityId == null || entityId.isBlank() || entityId.equals(a.getEntityId()))
                .toList();
    }
}
