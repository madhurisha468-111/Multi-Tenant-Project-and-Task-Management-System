package com.workspace.saas.service;

import com.workspace.saas.domain.entity.AppNotification;
import com.workspace.saas.domain.entity.UserAccount;
import com.workspace.saas.domain.enums.NotificationType;
import com.workspace.saas.domain.enums.Permission;
import com.workspace.saas.domain.util.IdGenerator;
import com.workspace.saas.dto.DomainDtos.CreateNotificationRequest;
import com.workspace.saas.exception.ResourceNotFoundException;
import com.workspace.saas.repository.AppNotificationRepository;
import com.workspace.saas.security.TenantSecurityService;
import java.time.Instant;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class NotificationService {

    private final AppNotificationRepository notificationRepo;
    private final TenantSecurityService tenantSecurity;

    public NotificationService(AppNotificationRepository notificationRepo, TenantSecurityService tenantSecurity) {
        this.notificationRepo = notificationRepo;
        this.tenantSecurity = tenantSecurity;
    }

    @Transactional(readOnly = true)
    public List<AppNotification> listNotifications(String workspaceId, Boolean unreadOnly) {
        tenantSecurity.requirePermission(workspaceId, Permission.WORKSPACE_VIEW);
        UserAccount user = tenantSecurity.requireCurrentUser();
        return notificationRepo.findByWorkspaceIdAndUserIdOrderByCreatedAtDesc(workspaceId, user.getId())
                .stream()
                .filter(n -> unreadOnly == null || !unreadOnly || !n.isRead())
                .toList();
    }

    @Transactional
    public AppNotification createNotification(String workspaceId, CreateNotificationRequest req) {
        tenantSecurity.requirePermission(workspaceId, Permission.WORKSPACE_VIEW);
        UserAccount user = tenantSecurity.requireCurrentUser();
        String targetUserId = (req.userId() != null && !req.userId().isBlank()) ? req.userId() : user.getId();
        return push(
                workspaceId,
                targetUserId,
                req.title().trim(),
                req.message().trim(),
                req.type() != null ? req.type() : NotificationType.INFO,
                req.link() != null && !req.link().isBlank() ? req.link().trim() : "/"
        );
    }

    @Transactional
    public AppNotification push(
            String workspaceId,
            String userId,
            String title,
            String message,
            NotificationType type,
            String link) {
        AppNotification n = new AppNotification();
        n.setId(IdGenerator.nextId("notif"));
        n.setWorkspaceId(workspaceId);
        n.setUserId(userId);
        n.setTitle(title);
        n.setMessage(message);
        n.setType(type != null ? type : NotificationType.INFO);
        n.setRead(false);
        n.setLink(link != null ? link : "/");
        n.setCreatedAt(Instant.now().toString());
        return notificationRepo.save(n);
    }

    @Transactional
    public AppNotification markRead(String workspaceId, String notificationId) {
        tenantSecurity.requirePermission(workspaceId, Permission.WORKSPACE_VIEW);
        UserAccount user = tenantSecurity.requireCurrentUser();
        AppNotification n = notificationRepo.findByIdAndWorkspaceIdAndUserId(notificationId, workspaceId, user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Notification not found."));
        n.setRead(true);
        return notificationRepo.save(n);
    }

    @Transactional
    public void markAllRead(String workspaceId) {
        tenantSecurity.requirePermission(workspaceId, Permission.WORKSPACE_VIEW);
        UserAccount user = tenantSecurity.requireCurrentUser();
        List<AppNotification> items = notificationRepo.findByWorkspaceIdAndUserIdOrderByCreatedAtDesc(workspaceId, user.getId());
        for (AppNotification n : items) {
            if (!n.isRead()) {
                n.setRead(true);
                notificationRepo.save(n);
            }
        }
    }

    @Transactional
    public void deleteNotification(String workspaceId, String notificationId) {
        tenantSecurity.requirePermission(workspaceId, Permission.WORKSPACE_VIEW);
        UserAccount user = tenantSecurity.requireCurrentUser();
        AppNotification n = notificationRepo.findByIdAndWorkspaceIdAndUserId(notificationId, workspaceId, user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Notification not found."));
        notificationRepo.delete(n);
    }
}
