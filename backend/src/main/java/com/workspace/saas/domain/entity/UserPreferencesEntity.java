package com.workspace.saas.domain.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "user_preferences")
public class UserPreferencesEntity {

    @Id
    @Column(name = "user_id", length = 64)
    private String userId;

    @Column(nullable = false)
    private String theme = "light";

    @Column(name = "compact_sidebar", nullable = false)
    private boolean compactSidebar = false;

    @Column(name = "email_notifications", nullable = false)
    private boolean emailNotifications = true;

    @Column(name = "task_assigned_alerts", nullable = false)
    private boolean taskAssignedAlerts = true;

    @Column(name = "due_date_reminders", nullable = false)
    private boolean dueDateReminders = true;

    @Column(name = "weekly_digest", nullable = false)
    private boolean weeklyDigest = false;

    @Column(name = "mention_alerts", nullable = false)
    private boolean mentionAlerts = true;

    public UserPreferencesEntity() {}

    public static UserPreferencesEntity defaultsFor(String userId) {
        UserPreferencesEntity prefs = new UserPreferencesEntity();
        prefs.setUserId(userId);
        return prefs;
    }

    public String getUserId() { return userId; }
    public void setUserId(String userId) { this.userId = userId; }

    public String getTheme() { return theme; }
    public void setTheme(String theme) { this.theme = theme; }

    public boolean isCompactSidebar() { return compactSidebar; }
    public void setCompactSidebar(boolean compactSidebar) { this.compactSidebar = compactSidebar; }

    public boolean isEmailNotifications() { return emailNotifications; }
    public void setEmailNotifications(boolean emailNotifications) { this.emailNotifications = emailNotifications; }

    public boolean isTaskAssignedAlerts() { return taskAssignedAlerts; }
    public void setTaskAssignedAlerts(boolean taskAssignedAlerts) { this.taskAssignedAlerts = taskAssignedAlerts; }

    public boolean isDueDateReminders() { return dueDateReminders; }
    public void setDueDateReminders(boolean dueDateReminders) { this.dueDateReminders = dueDateReminders; }

    public boolean isWeeklyDigest() { return weeklyDigest; }
    public void setWeeklyDigest(boolean weeklyDigest) { this.weeklyDigest = weeklyDigest; }

    public boolean isMentionAlerts() { return mentionAlerts; }
    public void setMentionAlerts(boolean mentionAlerts) { this.mentionAlerts = mentionAlerts; }
}
