package com.workspace.saas.security;

import com.workspace.saas.domain.entity.UserAccount;
import java.util.Collection;
import java.util.List;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

public class UserPrincipal implements UserDetails {

    private final String userId;
    private final String email;
    private final String name;
    private final String avatarInitials;
    private final String passwordHash;

    public UserPrincipal(UserAccount account) {
        this.userId = account.getId();
        this.email = account.getEmail();
        this.name = account.getName();
        this.avatarInitials = account.getAvatarInitials();
        this.passwordHash = account.getPasswordHash();
    }

    public String getUserId() { return userId; }
    public String getEmail() { return email; }
    public String getName() { return name; }
    public String getAvatarInitials() { return avatarInitials; }

    @Override
    public Collection<? extends GrantedAuthority> getAuthorities() {
        return List.of(new SimpleGrantedAuthority("ROLE_USER"));
    }

    @Override
    public String getPassword() { return passwordHash; }

    @Override
    public String getUsername() { return email; }
}
