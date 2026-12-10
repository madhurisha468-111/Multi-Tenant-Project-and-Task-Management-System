package com.workspace.saas.controller;

import com.workspace.saas.domain.entity.UserPreferencesEntity;
import com.workspace.saas.domain.entity.UserSession;
import com.workspace.saas.dto.AuthDtos.AuthUserDto;
import com.workspace.saas.dto.AuthDtos.ChangePasswordRequest;
import com.workspace.saas.dto.AuthDtos.ToggleTwoFactorRequest;
import com.workspace.saas.dto.AuthDtos.UpdatePreferencesRequest;
import com.workspace.saas.dto.AuthDtos.UpdateProfileRequest;
import com.workspace.saas.service.UserService;
import jakarta.validation.Valid;
import java.util.List;
import java.util.Map;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/users/me")
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @PutMapping("/profile")
    public AuthUserDto updateProfile(@Valid @RequestBody UpdateProfileRequest request) {
        return userService.updateProfile(request);
    }

    @PutMapping("/password")
    public Map<String, Object> changePassword(@Valid @RequestBody ChangePasswordRequest request) {
        userService.changePassword(request);
        return Map.of("ok", true);
    }

    @PutMapping("/two-factor")
    public AuthUserDto toggleTwoFactor(@RequestBody ToggleTwoFactorRequest request) {
        return userService.toggleTwoFactor(request.enabled());
    }

    @GetMapping("/preferences")
    public UserPreferencesEntity getPreferences() {
        return userService.getPreferences();
    }

    @PutMapping("/preferences")
    public UserPreferencesEntity updatePreferences(@RequestBody UpdatePreferencesRequest request) {
        return userService.updatePreferences(request);
    }

    @GetMapping("/sessions")
    public List<UserSession> listSessions() {
        return userService.listSessions();
    }

    @DeleteMapping("/sessions/{sessionId}")
    public Map<String, Object> revokeSession(@PathVariable String sessionId) {
        userService.revokeSession(sessionId);
        return Map.of("ok", true);
    }
}
