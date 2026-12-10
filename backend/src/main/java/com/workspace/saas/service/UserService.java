package com.workspace.saas.service;

import com.workspace.saas.domain.entity.UserAccount;
import com.workspace.saas.domain.entity.UserPreferencesEntity;
import com.workspace.saas.domain.entity.UserSession;
import com.workspace.saas.domain.util.IdGenerator;
import com.workspace.saas.dto.AuthDtos.AuthUserDto;
import com.workspace.saas.dto.AuthDtos.ChangePasswordRequest;
import com.workspace.saas.dto.AuthDtos.UpdatePreferencesRequest;
import com.workspace.saas.dto.AuthDtos.UpdateProfileRequest;
import com.workspace.saas.exception.BadRequestException;
import com.workspace.saas.repository.UserAccountRepository;
import com.workspace.saas.repository.UserPreferencesRepository;
import com.workspace.saas.repository.UserSessionRepository;
import com.workspace.saas.security.TenantSecurityService;
import java.util.List;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class UserService {

    private final TenantSecurityService tenantSecurity;
    private final UserAccountRepository userRepo;
    private final UserPreferencesRepository prefsRepo;
    private final UserSessionRepository sessionRepo;
    private final PasswordEncoder passwordEncoder;

    public UserService(
            TenantSecurityService tenantSecurity,
            UserAccountRepository userRepo,
            UserPreferencesRepository prefsRepo,
            UserSessionRepository sessionRepo,
            PasswordEncoder passwordEncoder) {
        this.tenantSecurity = tenantSecurity;
        this.userRepo = userRepo;
        this.prefsRepo = prefsRepo;
        this.sessionRepo = sessionRepo;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional(readOnly = true)
    public AuthUserDto getCurrentUser() {
        return AuthService.toDto(tenantSecurity.requireCurrentUser());
    }

    @Transactional
    public AuthUserDto updateProfile(UpdateProfileRequest request) {
        UserAccount user = tenantSecurity.requireCurrentUser();
        String nextName = request.name().trim();
        user.setName(nextName);
        user.setAvatarInitials(IdGenerator.computeInitials(nextName));
        if (request.jobTitle() != null) {
            user.setJobTitle(request.jobTitle().trim());
        }
        if (request.phone() != null) {
            user.setPhone(request.phone().trim());
        }
        if (request.timezone() != null && !request.timezone().isBlank()) {
            user.setTimezone(request.timezone().trim());
        }
        return AuthService.toDto(userRepo.save(user));
    }

    @Transactional
    public void changePassword(ChangePasswordRequest request) {
        UserAccount user = tenantSecurity.requireCurrentUser();
        if (!passwordEncoder.matches(request.currentPassword(), user.getPasswordHash())) {
            throw new BadRequestException("Current password is incorrect.");
        }
        user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
        userRepo.save(user);
    }

    @Transactional
    public AuthUserDto toggleTwoFactor(boolean enabled) {
        UserAccount user = tenantSecurity.requireCurrentUser();
        user.setTwoFactorEnabled(enabled);
        return AuthService.toDto(userRepo.save(user));
    }

    @Transactional(readOnly = true)
    public UserPreferencesEntity getPreferences() {
        UserAccount user = tenantSecurity.requireCurrentUser();
        return prefsRepo.findById(user.getId())
                .orElseGet(() -> UserPreferencesEntity.defaultsFor(user.getId()));
    }

    @Transactional
    public UserPreferencesEntity updatePreferences(UpdatePreferencesRequest request) {
        UserAccount user = tenantSecurity.requireCurrentUser();
        UserPreferencesEntity prefs = prefsRepo.findById(user.getId())
                .orElseGet(() -> UserPreferencesEntity.defaultsFor(user.getId()));
        if (request.theme() != null) prefs.setTheme(request.theme());
        if (request.compactSidebar() != null) prefs.setCompactSidebar(request.compactSidebar());
        if (request.emailNotifications() != null) prefs.setEmailNotifications(request.emailNotifications());
        if (request.taskAssignedAlerts() != null) prefs.setTaskAssignedAlerts(request.taskAssignedAlerts());
        if (request.dueDateReminders() != null) prefs.setDueDateReminders(request.dueDateReminders());
        if (request.weeklyDigest() != null) prefs.setWeeklyDigest(request.weeklyDigest());
        if (request.mentionAlerts() != null) prefs.setMentionAlerts(request.mentionAlerts());
        return prefsRepo.save(prefs);
    }

    @Transactional(readOnly = true)
    public List<UserSession> listSessions() {
        UserAccount user = tenantSecurity.requireCurrentUser();
        return sessionRepo.findByUserIdOrderByCreatedAtDesc(user.getId());
    }

    @Transactional
    public void revokeSession(String sessionId) {
        UserAccount user = tenantSecurity.requireCurrentUser();
        sessionRepo.deleteByIdAndUserId(sessionId, user.getId());
    }
}
