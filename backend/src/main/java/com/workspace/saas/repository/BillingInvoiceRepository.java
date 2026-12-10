package com.workspace.saas.repository;

import com.workspace.saas.domain.entity.BillingInvoice;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface BillingInvoiceRepository extends JpaRepository<BillingInvoice, String> {
    List<BillingInvoice> findByWorkspaceIdOrderByDateDesc(String workspaceId);
    void deleteByWorkspaceId(String workspaceId);
}
