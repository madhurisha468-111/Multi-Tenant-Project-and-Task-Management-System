package com.workspace.saas.repository;

import com.workspace.saas.domain.entity.PaymentMethod;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PaymentMethodRepository extends JpaRepository<PaymentMethod, String> {
    List<PaymentMethod> findByWorkspaceId(String workspaceId);
    Optional<PaymentMethod> findByIdAndWorkspaceId(String id, String workspaceId);
    void deleteByWorkspaceId(String workspaceId);
}
