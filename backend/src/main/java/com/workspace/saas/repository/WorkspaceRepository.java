package com.workspace.saas.repository;

import com.workspace.saas.domain.entity.Workspace;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface WorkspaceRepository extends JpaRepository<Workspace, String> {
    @Query("SELECT w FROM Workspace w WHERE w.id IN (SELECT m.workspaceId FROM TeamMember m WHERE m.userId = :userId)")
    List<Workspace> findAllForUser(@Param("userId") String userId);
}
