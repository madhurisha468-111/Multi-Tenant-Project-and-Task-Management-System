package com.workspace.saas.domain.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "password_reset_tokens")
public class PasswordResetToken {

    @Id
    @Column(length = 64)
    private String token;

    @Column(nullable = false)
    private String email;

    @Column(name = "expires_at_epoch_ms", nullable = false)
    private long expiresAtEpochMs;

    @Column(nullable = false)
    private boolean used = false;

    public PasswordResetToken() {}

    public String getToken() { return token; }
    public void setToken(String token) { this.token = token; }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public long getExpiresAtEpochMs() { return expiresAtEpochMs; }
    public void setExpiresAtEpochMs(long expiresAtEpochMs) { this.expiresAtEpochMs = expiresAtEpochMs; }

    public boolean isUsed() { return used; }
    public void setUsed(boolean used) { this.used = used; }
}
