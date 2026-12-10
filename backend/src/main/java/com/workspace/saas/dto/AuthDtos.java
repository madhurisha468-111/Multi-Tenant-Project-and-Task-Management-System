package com.workspace.saas.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public final class AuthDtos {

    private AuthDtos() {}

    public record LoginRequest(
            @NotBlank @Email String email,
            @NotBlank String password,
            Boolean rememberMe
    ) {}

    public record RegisterRequest(
            @NotBlank @Size(min = 2, max = 120) String name,
            @NotBlank @Email String email,
            @NotBlank @Size(min = 8, max = 128) String password,
            String jobTitle
    ) {}

    public record ForgotPasswordRequest(
            @NotBlank @Email String email
    ) {}

    public record ResetPasswordRequest(
            @NotBlank String token,
            @NotBlank @Size(min = 8, max = 128) String newPassword
    ) {}

    public record AuthUserDto(
            String id,
            String name,
            String email,
            String avatarInitials,
            String jobTitle,
            String phone,
            String timezone,
            boolean twoFactorEnabled,
            String createdAt
    ) {}

    public record AuthResponse(
            boolean ok,
            String token,
            AuthUserDto user,
            String error
    ) {
        public static AuthResponse success(String token, AuthUserDto user) {
            return new AuthResponse(true, token, user, null);
        }

        public static AuthResponse failure(String error) {
            return new AuthResponse(false, null, null, error);
        }
    }

    public record PasswordResetResponse(
            boolean ok,
            String token,
            String error
    ) {}

    public record UpdateProfileRequest(
            @NotBlank String name,
            String jobTitle,
            String phone,
            String timezone
    ) {}

    public record ChangePasswordRequest(
            @NotBlank String currentPassword,
            @NotBlank @Size(min = 8, max = 128) String newPassword
    ) {}

    public record ToggleTwoFactorRequest(boolean enabled) {}

    public record UpdatePreferencesRequest(
            String theme,
            Boolean compactSidebar,
            Boolean emailNotifications,
            Boolean taskAssignedAlerts,
            Boolean dueDateReminders,
            Boolean weeklyDigest,
            Boolean mentionAlerts
    ) {}
}
