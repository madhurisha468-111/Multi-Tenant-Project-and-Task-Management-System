package com.workspace.saas.service;

import com.workspace.saas.domain.entity.BillingInvoice;
import com.workspace.saas.domain.entity.PaymentMethod;
import com.workspace.saas.domain.entity.TeamMember;
import com.workspace.saas.domain.entity.Workspace;
import com.workspace.saas.domain.enums.ActivityEntityType;
import com.workspace.saas.domain.enums.BillingCycle;
import com.workspace.saas.domain.enums.InvoiceStatus;
import com.workspace.saas.domain.enums.Permission;
import com.workspace.saas.domain.enums.SubscriptionPlanId;
import com.workspace.saas.domain.util.IdGenerator;
import com.workspace.saas.dto.BillingAndAnalyticsDtos.AddPaymentMethodRequest;
import com.workspace.saas.dto.BillingAndAnalyticsDtos.BillingSummaryDto;
import com.workspace.saas.dto.BillingAndAnalyticsDtos.SubscriptionPlanDto;
import com.workspace.saas.dto.BillingAndAnalyticsDtos.UpdateSubscriptionRequest;
import com.workspace.saas.exception.ResourceNotFoundException;
import com.workspace.saas.repository.BillingInvoiceRepository;
import com.workspace.saas.repository.PaymentMethodRepository;
import com.workspace.saas.repository.ProjectRepository;
import com.workspace.saas.repository.TeamMemberRepository;
import com.workspace.saas.repository.WorkspaceRepository;
import com.workspace.saas.security.TenantSecurityService;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Locale;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class BillingService {

    private static final List<SubscriptionPlanDto> PLANS = List.of(
            new SubscriptionPlanDto(
                    SubscriptionPlanId.FREE,
                    "Starter",
                    "For small teams getting organized",
                    0,
                    0,
                    5,
                    3,
                    5,
                    List.of(
                            "Up to 5 team members",
                            "Up to 3 active projects",
                            "Kanban board & task checklists",
                            "Basic workspace activity log"
                    ),
                    false
            ),
            new SubscriptionPlanDto(
                    SubscriptionPlanId.PRO,
                    "Pro",
                    "For growing product & engineering teams",
                    49,
                    470,
                    25,
                    25,
                    100,
                    List.of(
                            "Up to 25 team members",
                            "Up to 25 concurrent projects",
                            "Advanced reports & CSV exports",
                            "AI task breakdown & risk insights",
                            "Role-based access control"
                    ),
                    true
            ),
            new SubscriptionPlanDto(
                    SubscriptionPlanId.ENTERPRISE,
                    "Enterprise",
                    "For multi-department scale & compliance",
                    149,
                    1490,
                    "Unlimited",
                    "Unlimited",
                    1000,
                    List.of(
                            "Unlimited team members & projects",
                            "SAML 2.0 SSO & audit retention",
                            "Dedicated SLA & priority support",
                            "Custom security policies & webhooks",
                            "Full AI workspace intelligence"
                    ),
                    false
            )
    );

    private final WorkspaceRepository workspaceRepo;
    private final TeamMemberRepository memberRepo;
    private final ProjectRepository projectRepo;
    private final BillingInvoiceRepository invoiceRepo;
    private final PaymentMethodRepository paymentMethodRepo;
    private final TenantSecurityService tenantSecurity;
    private final ActivityService activityService;

    public BillingService(
            WorkspaceRepository workspaceRepo,
            TeamMemberRepository memberRepo,
            ProjectRepository projectRepo,
            BillingInvoiceRepository invoiceRepo,
            PaymentMethodRepository paymentMethodRepo,
            TenantSecurityService tenantSecurity,
            ActivityService activityService) {
        this.workspaceRepo = workspaceRepo;
        this.memberRepo = memberRepo;
        this.projectRepo = projectRepo;
        this.invoiceRepo = invoiceRepo;
        this.paymentMethodRepo = paymentMethodRepo;
        this.tenantSecurity = tenantSecurity;
        this.activityService = activityService;
    }

    public List<SubscriptionPlanDto> getPlans() {
        return PLANS;
    }

    public SubscriptionPlanDto getPlanById(SubscriptionPlanId id) {
        return PLANS.stream().filter(p -> p.id() == id).findFirst().orElse(PLANS.get(0));
    }

    @Transactional(readOnly = true)
    public BillingSummaryDto getBillingSummary(String workspaceId) {
        tenantSecurity.requirePermission(workspaceId, Permission.BILLING_VIEW);
        Workspace ws = workspaceRepo.findById(workspaceId)
                .orElseThrow(() -> new ResourceNotFoundException("Workspace not found."));

        return new BillingSummaryDto(
                ws.getPlan(),
                ws.getBillingCycle(),
                ws.isAutoRenew(),
                ws.getBillingEmail(),
                memberRepo.countByWorkspaceId(workspaceId),
                projectRepo.countByWorkspaceId(workspaceId),
                getPlanById(ws.getPlan()),
                invoiceRepo.findByWorkspaceIdOrderByDateDesc(workspaceId),
                paymentMethodRepo.findByWorkspaceId(workspaceId)
        );
    }

    @Transactional
    public BillingSummaryDto updateSubscription(String workspaceId, UpdateSubscriptionRequest req) {
        TeamMember actor = tenantSecurity.requirePermission(workspaceId, Permission.BILLING_MANAGE);
        Workspace ws = workspaceRepo.findById(workspaceId)
                .orElseThrow(() -> new ResourceNotFoundException("Workspace not found."));

        SubscriptionPlanId previousPlan = ws.getPlan();
        BillingCycle previousCycle = ws.getBillingCycle();

        if (req.plan() != null) ws.setPlan(req.plan());
        if (req.billingCycle() != null) ws.setBillingCycle(req.billingCycle());
        if (req.autoRenew() != null) ws.setAutoRenew(req.autoRenew());
        if (req.billingEmail() != null) ws.setBillingEmail(req.billingEmail().trim());
        workspaceRepo.save(ws);

        boolean planOrCycleChanged = (req.plan() != null && req.plan() != previousPlan)
                || (req.billingCycle() != null && req.billingCycle() != previousCycle);

        SubscriptionPlanDto nextPlan = getPlanById(ws.getPlan());
        double price = ws.getBillingCycle() == BillingCycle.YEARLY
                ? nextPlan.yearlyPrice()
                : nextPlan.monthlyPrice();

        if (planOrCycleChanged && price > 0) {
            LocalDate today = LocalDate.now();
            LocalDate end = ws.getBillingCycle() == BillingCycle.YEARLY
                    ? today.plusYears(1)
                    : today.plusMonths(1);
            DateTimeFormatter fmt = DateTimeFormatter.ofPattern("MMM d, yyyy", Locale.ENGLISH);

            BillingInvoice inv = new BillingInvoice();
            inv.setId(IdGenerator.nextId("inv"));
            inv.setWorkspaceId(workspaceId);
            inv.setInvoiceNumber("INV-" + today.getYear() + "-" + (1000 + (int) (Math.random() * 9000)));
            inv.setDate(today.toString());
            inv.setAmount(price);
            inv.setStatus(InvoiceStatus.PAID);
            inv.setPlanName(nextPlan.name() + " Plan (" + (ws.getBillingCycle() == BillingCycle.YEARLY ? "Yearly" : "Monthly") + ")");
            inv.setPeriod(today.format(fmt) + " – " + end.format(fmt));
            invoiceRepo.save(inv);
        }

        activityService.log(
                workspaceId,
                ActivityEntityType.BILLING,
                workspaceId,
                ws.getName(),
                "updated subscription",
                actor.getId(),
                actor.getName(),
                "Plan: " + ws.getPlan() + " (" + ws.getBillingCycle() + ")"
        );

        return getBillingSummary(workspaceId);
    }

    @Transactional(readOnly = true)
    public List<BillingInvoice> listInvoices(String workspaceId) {
        tenantSecurity.requirePermission(workspaceId, Permission.BILLING_VIEW);
        return invoiceRepo.findByWorkspaceIdOrderByDateDesc(workspaceId);
    }

    @Transactional
    public PaymentMethod addPaymentMethod(String workspaceId, AddPaymentMethodRequest req) {
        TeamMember actor = tenantSecurity.requirePermission(workspaceId, Permission.BILLING_MANAGE);
        List<PaymentMethod> existing = paymentMethodRepo.findByWorkspaceId(workspaceId);
        boolean makeDefault = Boolean.TRUE.equals(req.isDefault()) || existing.isEmpty();

        if (makeDefault) {
            for (PaymentMethod pm : existing) {
                if (pm.isDefault()) {
                    pm.setDefault(false);
                    paymentMethodRepo.save(pm);
                }
            }
        }

        String cardNum = req.cardNumber().trim();
        String last4 = cardNum.substring(cardNum.length() - 4);

        PaymentMethod pm = new PaymentMethod();
        pm.setId(IdGenerator.nextId("pm"));
        pm.setWorkspaceId(workspaceId);
        pm.setBrand(req.brand().trim());
        pm.setLast4(last4);
        pm.setExpMonth(req.expMonth().trim());
        pm.setExpYear(req.expYear().trim());
        pm.setCardholderName(req.cardholderName().trim());
        pm.setDefault(makeDefault);

        PaymentMethod saved = paymentMethodRepo.save(pm);
        activityService.log(
                workspaceId,
                ActivityEntityType.BILLING,
                saved.getId(),
                saved.getBrand() + " •••• " + saved.getLast4(),
                "added payment method",
                actor.getId(),
                actor.getName(),
                "Cardholder: " + saved.getCardholderName()
        );
        return saved;
    }

    @Transactional
    public List<PaymentMethod> setDefaultPaymentMethod(String workspaceId, String paymentMethodId) {
        tenantSecurity.requirePermission(workspaceId, Permission.BILLING_MANAGE);
        paymentMethodRepo.findByIdAndWorkspaceId(paymentMethodId, workspaceId)
                .orElseThrow(() -> new ResourceNotFoundException("Payment method not found."));

        List<PaymentMethod> all = paymentMethodRepo.findByWorkspaceId(workspaceId);
        for (PaymentMethod pm : all) {
            pm.setDefault(pm.getId().equals(paymentMethodId));
            paymentMethodRepo.save(pm);
        }
        return all;
    }

    @Transactional
    public void removePaymentMethod(String workspaceId, String paymentMethodId) {
        tenantSecurity.requirePermission(workspaceId, Permission.BILLING_MANAGE);
        PaymentMethod pm = paymentMethodRepo.findByIdAndWorkspaceId(paymentMethodId, workspaceId)
                .orElseThrow(() -> new ResourceNotFoundException("Payment method not found."));
        paymentMethodRepo.delete(pm);
    }
}
