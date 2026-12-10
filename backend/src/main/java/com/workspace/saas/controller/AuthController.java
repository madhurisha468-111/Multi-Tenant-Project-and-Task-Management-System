package com.workspace.saas.controller;

import com.workspace.saas.dto.AuthDtos.AuthResponse;
import com.workspace.saas.dto.AuthDtos.AuthUserDto;
import com.workspace.saas.dto.AuthDtos.ForgotPasswordRequest;
import com.workspace.saas.dto.AuthDtos.LoginRequest;
import com.workspace.saas.dto.AuthDtos.PasswordResetResponse;
import com.workspace.saas.dto.AuthDtos.RegisterRequest;
import com.workspace.saas.dto.AuthDtos.ResetPasswordRequest;
import com.workspace.saas.service.AuthService;
import com.workspace.saas.service.UserService;
import jakarta.validation.Valid;
import java.util.Map;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/auth")
public class AuthController {

    private final AuthService authService;
    private final UserService userService;

    public AuthController(AuthService authService, UserService userService) {
        this.authService = authService;
        this.userService = userService;
    }

    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(
            @Valid @RequestBody LoginRequest request,
            @RequestHeader(value = HttpHeaders.USER_AGENT, required = false) String userAgent) {
        AuthResponse res = authService.login(request, userAgent);
        return res.ok() ? ResponseEntity.ok(res) : ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(res);
    }

    @PostMapping("/register")
    public ResponseEntity<AuthResponse> register(
            @Valid @RequestBody RegisterRequest request,
            @RequestHeader(value = HttpHeaders.USER_AGENT, required = false) String userAgent) {
        AuthResponse res = authService.register(request, userAgent);
        return res.ok() ? ResponseEntity.status(HttpStatus.CREATED).body(res)
                : ResponseEntity.status(HttpStatus.CONFLICT).body(res);
    }

    @PostMapping("/forgot-password")
    public ResponseEntity<PasswordResetResponse> forgotPassword(@Valid @RequestBody ForgotPasswordRequest request) {
        PasswordResetResponse res = authService.requestPasswordReset(request);
        return res.ok() ? ResponseEntity.ok(res) : ResponseEntity.status(HttpStatus.NOT_FOUND).body(res);
    }

    @PostMapping("/reset-password")
    public ResponseEntity<PasswordResetResponse> resetPassword(@Valid @RequestBody ResetPasswordRequest request) {
        PasswordResetResponse res = authService.resetPassword(request);
        return res.ok() ? ResponseEntity.ok(res) : ResponseEntity.badRequest().body(res);
    }

    @PostMapping("/logout")
    public Map<String, Object> logout() {
        return Map.of("ok", true);
    }

    @GetMapping("/me")
    public AuthUserDto me() {
        return userService.getCurrentUser();
    }
}
