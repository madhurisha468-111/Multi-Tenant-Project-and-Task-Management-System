package com.workspace.saas.repository;

import com.workspace.saas.domain.entity.UserSession;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface UserSessionRepository extends JpaRepository<UserSession, String> {
    List<UserSession> findByUserIdOrderByCreatedAtDesc(String userId);
    void deleteByIdAndUserId(String id, String userId);
}
