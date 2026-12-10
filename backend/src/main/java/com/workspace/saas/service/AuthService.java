package com.workspace.saas.service;

import com.workspace.saas.domain.entity.PasswordResetToken;
import com.workspace.saas.domain.entity.TeamMember;
import com.workspace.saas.domain.entity.UserAccount;
import com.workspace.saas.domain.entity.UserPreferencesEntity;
import com.workspace.saas.domain.entity.UserSession;
import com.workspace.saas.domain.enums.MemberStatus;
import com.workspace.saas.domain.util.IdGenerator;
import com.workspace.saas.dto.AuthDtos.AuthResponse;
import com.workspace.saas.dto.AuthDtos.AuthUserDto;
import com.workspace.saas.dto.AuthDtos.ForgotPasswordRequest;
import com.workspace.saas.dto.AuthDtos.LoginRequest;
import com.workspace.saas.dto.AuthDtos.PasswordResetResponse;
import com.workspace.saas.dto.AuthDtos.RegisterRequest;
import com.workspace.saas.dto.AuthDtos.ResetPasswordRequest;
import com.workspace.saas.repository.PasswordResetTokenRepository;
import com.workspace.saas.repository.TeamMemberRepository;
import com.workspace.saas.repository.UserAccountRepository;
import com.workspace.saas.repository.UserPreferencesRepository;
import com.workspace.saas.repository.UserSessionRepository;
import com.workspace.saas.security.JwtService;
import java.time.Instant;
import java.util.List;
import java.util.Locale;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private final UserAccountRepository userRepo;
    private final UserPreferencesRepository prefsRepo;
    private final UserSessionRepository sessionRepo;
    private final PasswordResetTokenRepository resetTokenRepo;
    private final TeamMemberRepository memberRepo;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AuthService(
            UserAccountRepository userRepo,
            UserPreferencesRepository prefsRepo,
            UserSessionRepository sessionRepo,
            PasswordResetTokenRepository resetTokenRepo,
            TeamMemberRepository memberRepo,
            PasswordEncoder passwordEncoder,
            JwtService jwtService) {
        this.userRepo = userRepo;
        this.prefsRepo = prefsRepo;
        this.sessionRepo = sessionRepo;
        this.resetTokenRepo = resetTokenRepo;
        this.memberRepo = memberRepo;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    @Transactional
    public AuthResponse login(LoginRequest request, String userAgent) {
        String normalizedEmail = request.email().trim().toLowerCase(Locale.ROOT);
        UserAccount account = userRepo.findByEmailIgnoreCase(normalizedEmail).orElse(null);

        if (account == null || !passwordEncoder.matches(request.password(), account.getPasswordHash())) {
            return AuthResponse.failure("Invalid email or password. Try alex@acme.io / Password123!");
        }

        recordSession(account.getId(), userAgent);
        String token = jwtService.generateToken(account.getId(), account.getEmail());
        return AuthResponse.success(token, toDto(account));
    }

    @Transactional
    public AuthResponse register(RegisterRequest request, String userAgent) {
        String normalizedEmail = request.email().trim().toLowerCase(Locale.ROOT);
        if (userRepo.existsByEmailIgnoreCase(normalizedEmail)) {
            return AuthResponse.failure("An account with this email already exists.");
        }

        UserAccount account = new UserAccount();
        account.setId(IdGenerator.nextId("user"));
        account.setName(request.name().trim());
        account.setEmail(normalizedEmail);
        account.setPasswordHash(passwordEncoder.encode(request.password()));
        account.setAvatarInitials(IdGenerator.computeInitials(request.name()));
        account.setJobTitle(
                request.jobTitle() != null && !request.jobTitle().isBlank()
                        ? request.jobTitle().trim()
                        : "Workspace Owner");
        account.setPhone("");
        account.setTimezone("UTC");
        account.setTwoFactorEnabled(false);
        account.setCreatedAt(Instant.now().toString());
        userRepo.save(account);

        prefsRepo.save(UserPreferencesEntity.defaultsFor(account.getId()));

        // Link any pending workspace invitations for this email address
        List<TeamMember> pendingInvites = memberRepo.findByEmailIgnoreCaseAndUserIdIsNull(normalizedEmail);
        for (TeamMember invite : pendingInvites) {
            invite.setUserId(account.getId());
            if (invite.getStatus() == MemberStatus.INVITED) {
                invite.setStatus(MemberStatus.ACTIVE);
            }
            memberRepo.save(invite);
        }

        recordSession(account.getId(), userAgent);
        String token = jwtService.generateToken(account.getId(), account.getEmail());
        return AuthResponse.success(token, toDto(account));
    }

    @Transactional
    public PasswordResetResponse requestPasswordReset(ForgotPasswordRequest request) {
        String normalizedEmail = request.email().trim().toLowerCase(Locale.ROOT);
        if (!userRepo.existsByEmailIgnoreCase(normalizedEmail)) {
            return new PasswordResetResponse(false, null, "No account found with that email address.");
        }

        PasswordResetToken resetToken = new PasswordResetToken();
        resetToken.setToken(IdGenerator.nextId("rst"));
        resetToken.setEmail(normalizedEmail);
        resetToken.setExpiresAtEpochMs(System.currentTimeMillis() + 30 * 60 * 1000L);
        resetToken.setUsed(false);
        resetTokenRepo.save(resetToken);

        return new PasswordResetResponse(true, resetToken.getToken(), null);
    }

    @Transactional
    public PasswordResetResponse resetPassword(ResetPasswordRequest request) {
        PasswordResetToken entry = resetTokenRepo.findById(request.token()).orElse(null);
        if (entry == null || entry.isUsed() || entry.getExpiresAtEpochMs() < System.currentTimeMillis()) {
            return new PasswordResetResponse(false, null, "This reset link is invalid or has expired.");
        }

        UserAccount account = userRepo.findByEmailIgnoreCase(entry.getEmail()).orElse(null);
        if (account == null) {
            return new PasswordResetResponse(false, null, "Account no longer exists.");
        }

        account.setPasswordHash(passwordEncoder.encode(request.newPassword()));
        userRepo.save(account);

        entry.setUsed(true);
        resetTokenRepo.save(entry);
        return new PasswordResetResponse(true, null, null);
    }

    private void recordSession(String userId, String userAgent) {
        UserSession session = new UserSession();
        session.setId(IdGenerator.nextId("sess"));
        session.setUserId(userId);
        session.setDevice(userAgent != null && !userAgent.isBlank() ? abbreviateAgent(userAgent) : "Web Browser");
        session.setLocation("Local Session");
        session.setLastActive("Active now");
        session.setCreatedAt(Instant.now().toString());
        sessionRepo.save(session);
    }

    private String abbreviateAgent(String ua) {
        if (ua.length() <= 64) {
            return ua;
        }
        return ua.substring(0, 61) + "...";
    }

    public static AuthUserDto toDto(UserAccount account) {
        return new AuthUserDto(
                account.getId(),
                account.getName(),
                account.getEmail(),
                account.getAvatarInitials(),
                account.getJobTitle(),
                account.getPhone() != null ? account.getPhone() : "",
                account.getTimezone(),
                account.isTwoFactorEnabled(),
                account.getCreatedAt()
        );
    }
}
