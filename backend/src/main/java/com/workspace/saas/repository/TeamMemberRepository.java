package com.workspace.saas.repository;

import com.workspace.saas.domain.entity.TeamMember;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface TeamMemberRepository extends JpaRepository<TeamMember, String> {
    List<TeamMember> findByWorkspaceIdOrderByJoinedAtAsc(String workspaceId);
    Optional<TeamMember> findByWorkspaceIdAndUserId(String workspaceId, String userId);
    Optional<TeamMember> findByWorkspaceIdAndEmailIgnoreCase(String workspaceId, String email);
    List<TeamMember> findByEmailIgnoreCaseAndUserIdIsNull(String email);
    void deleteByWorkspaceId(String workspaceId);
    long countByWorkspaceId(String workspaceId);
}
