package com.workspace.saas.repository;

import com.workspace.saas.domain.entity.ProjectDiscussion;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ProjectDiscussionRepository extends JpaRepository<ProjectDiscussion, String> {
    List<ProjectDiscussion> findByWorkspaceIdAndProjectIdOrderByPinnedDescCreatedAtDesc(String workspaceId, String projectId);
    Optional<ProjectDiscussion> findByIdAndWorkspaceId(String id, String workspaceId);
    void deleteByProjectId(String projectId);
    void deleteByWorkspaceId(String workspaceId);
}
