package com.workspace.saas.repository;

import com.workspace.saas.domain.entity.Project;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ProjectRepository extends JpaRepository<Project, String> {
    List<Project> findByWorkspaceIdOrderByCreatedAtDesc(String workspaceId);
    Optional<Project> findByIdAndWorkspaceId(String id, String workspaceId);
    void deleteByWorkspaceId(String workspaceId);
    long countByWorkspaceId(String workspaceId);
}
