package com.workspace.saas.config;

import com.workspace.saas.domain.entity.ActivityLog;
import com.workspace.saas.domain.entity.AppNotification;
import com.workspace.saas.domain.entity.BillingInvoice;
import com.workspace.saas.domain.entity.DiscussionReply;
import com.workspace.saas.domain.entity.PaymentMethod;
import com.workspace.saas.domain.entity.Project;
import com.workspace.saas.domain.entity.ProjectDiscussion;
import com.workspace.saas.domain.entity.Task;
import com.workspace.saas.domain.entity.TaskComment;
import com.workspace.saas.domain.entity.TaskSubtask;
import com.workspace.saas.domain.entity.TeamMember;
import com.workspace.saas.domain.entity.UserAccount;
import com.workspace.saas.domain.entity.UserPreferencesEntity;
import com.workspace.saas.domain.entity.UserSession;
import com.workspace.saas.domain.entity.Workspace;
import com.workspace.saas.domain.enums.ActivityEntityType;
import com.workspace.saas.domain.enums.BillingCycle;
import com.workspace.saas.domain.enums.InvoiceStatus;
import com.workspace.saas.domain.enums.MemberStatus;
import com.workspace.saas.domain.enums.NotificationType;
import com.workspace.saas.domain.enums.PriorityLevel;
import com.workspace.saas.domain.enums.ProjectStatus;
import com.workspace.saas.domain.enums.SubscriptionPlanId;
import com.workspace.saas.domain.enums.TaskStatus;
import com.workspace.saas.domain.enums.WorkspaceRole;
import com.workspace.saas.repository.ActivityLogRepository;
import com.workspace.saas.repository.AppNotificationRepository;
import com.workspace.saas.repository.BillingInvoiceRepository;
import com.workspace.saas.repository.PaymentMethodRepository;
import com.workspace.saas.repository.ProjectDiscussionRepository;
import com.workspace.saas.repository.ProjectRepository;
import com.workspace.saas.repository.TaskCommentRepository;
import com.workspace.saas.repository.TaskRepository;
import com.workspace.saas.repository.TeamMemberRepository;
import com.workspace.saas.repository.UserAccountRepository;
import com.workspace.saas.repository.UserPreferencesRepository;
import com.workspace.saas.repository.UserSessionRepository;
import com.workspace.saas.repository.WorkspaceRepository;
import java.util.List;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
public class DatabaseSeeder implements CommandLineRunner {

    private final boolean seedEnabled;
    private final UserAccountRepository userRepo;
    private final UserPreferencesRepository prefsRepo;
    private final UserSessionRepository sessionRepo;
    private final WorkspaceRepository workspaceRepo;
    private final TeamMemberRepository memberRepo;
    private final ProjectRepository projectRepo;
    private final TaskRepository taskRepo;
    private final TaskCommentRepository commentRepo;
    private final ProjectDiscussionRepository discussionRepo;
    private final ActivityLogRepository activityRepo;
    private final AppNotificationRepository notificationRepo;
    private final BillingInvoiceRepository invoiceRepo;
    private final PaymentMethodRepository paymentMethodRepo;
    private final PasswordEncoder passwordEncoder;

    public DatabaseSeeder(
            @Value("${app.seed.enabled:true}") boolean seedEnabled,
            UserAccountRepository userRepo,
            UserPreferencesRepository prefsRepo,
            UserSessionRepository sessionRepo,
            WorkspaceRepository workspaceRepo,
            TeamMemberRepository memberRepo,
            ProjectRepository projectRepo,
            TaskRepository taskRepo,
            TaskCommentRepository commentRepo,
            ProjectDiscussionRepository discussionRepo,
            ActivityLogRepository activityRepo,
            AppNotificationRepository notificationRepo,
            BillingInvoiceRepository invoiceRepo,
            PaymentMethodRepository paymentMethodRepo,
            PasswordEncoder passwordEncoder) {
        this.seedEnabled = seedEnabled;
        this.userRepo = userRepo;
        this.prefsRepo = prefsRepo;
        this.sessionRepo = sessionRepo;
        this.workspaceRepo = workspaceRepo;
        this.memberRepo = memberRepo;
        this.projectRepo = projectRepo;
        this.taskRepo = taskRepo;
        this.commentRepo = commentRepo;
        this.discussionRepo = discussionRepo;
        this.activityRepo = activityRepo;
        this.notificationRepo = notificationRepo;
        this.invoiceRepo = invoiceRepo;
        this.paymentMethodRepo = paymentMethodRepo;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @Transactional
    public void run(String... args) {
        if (!seedEnabled || userRepo.count() > 0) {
            return;
        }

        seedUsers();
        seedWorkspaces();
        seedMembers();
        seedProjects();
        seedTasks();
        seedComments();
        seedDiscussions();
        seedActivities();
        seedNotifications();
        seedBilling();
    }

    private void seedUsers() {
        String encoded = passwordEncoder.encode("Password123!");

        UserAccount alex = new UserAccount();
        alex.setId("user-1");
        alex.setName("Alex Rivera");
        alex.setEmail("alex@acme.io");
        alex.setPasswordHash(encoded);
        alex.setAvatarInitials("AR");
        alex.setJobTitle("VP of Product & Engineering");
        alex.setPhone("+1 (415) 890-4312");
        alex.setTimezone("America/Los_Angeles");
        alex.setTwoFactorEnabled(true);
        alex.setCreatedAt("2026-01-15T09:00:00Z");

        UserAccount priya = new UserAccount();
        priya.setId("user-2");
        priya.setName("Priya Nair");
        priya.setEmail("priya@stellar.dev");
        priya.setPasswordHash(encoded);
        priya.setAvatarInitials("PN");
        priya.setJobTitle("Founder & CTO");
        priya.setPhone("+1 (646) 310-8874");
        priya.setTimezone("America/New_York");
        priya.setTwoFactorEnabled(false);
        priya.setCreatedAt("2026-03-02T11:30:00Z");

        userRepo.saveAll(List.of(alex, priya));
        prefsRepo.saveAll(List.of(
                UserPreferencesEntity.defaultsFor("user-1"),
                UserPreferencesEntity.defaultsFor("user-2")
        ));

        UserSession s1 = new UserSession();
        s1.setId("sess-1");
        s1.setUserId("user-1");
        s1.setDevice("Chrome on Windows 11");
        s1.setLocation("San Francisco, US");
        s1.setLastActive("Active now");
        s1.setCreatedAt("2026-12-10T09:00:00Z");

        UserSession s2 = new UserSession();
        s2.setId("sess-2");
        s2.setUserId("user-1");
        s2.setDevice("Safari on macOS Sonoma");
        s2.setLocation("San Jose, US");
        s2.setLastActive("2 hours ago");
        s2.setCreatedAt("2026-12-10T07:00:00Z");

        sessionRepo.saveAll(List.of(s1, s2));
    }

    private void seedWorkspaces() {
        workspaceRepo.saveAll(List.of(
                ws("workspace-1", "Acme Product Studio", "acme-product-studio",
                        "Core SaaS platform roadmap, customer portal, and cloud infrastructure.",
                        "B2B Cloud Software", "America/Los_Angeles", "2026-01-15T09:05:00Z",
                        "user-1", SubscriptionPlanId.PRO, BillingCycle.MONTHLY, true, "billing@acme.io"),
                ws("workspace-2", "Nimbus Engineering", "nimbus-engineering",
                        "Distributed API gateway, observability, and platform reliability initiatives.",
                        "Developer Infrastructure", "America/New_York", "2026-02-18T14:20:00Z",
                        "user-99", SubscriptionPlanId.ENTERPRISE, BillingCycle.YEARLY, true, "finance@nimbus.dev"),
                ws("workspace-3", "Horizon Design Ops", "horizon-design-ops",
                        "Design system governance, accessibility audits, and brand refresh.",
                        "Design & UX", "Europe/London", "2026-04-10T10:00:00Z",
                        "user-98", SubscriptionPlanId.FREE, BillingCycle.MONTHLY, false, "ops@horizondesign.co"),
                ws("workspace-4", "Stellar Analytics", "stellar-analytics",
                        "Isolated customer intelligence tenant for Stellar Analytics Inc.",
                        "Data & BI", "America/New_York", "2026-03-02T11:45:00Z",
                        "user-2", SubscriptionPlanId.PRO, BillingCycle.MONTHLY, true, "priya@stellar.dev")
        ));
    }

    private Workspace ws(String id, String name, String slug, String desc, String industry, String tz,
                         String createdAt, String ownerId, SubscriptionPlanId plan, BillingCycle cycle,
                         boolean autoRenew, String billingEmail) {
        Workspace w = new Workspace();
        w.setId(id);
        w.setName(name);
        w.setSlug(slug);
        w.setDescription(desc);
        w.setIndustry(industry);
        w.setTimezone(tz);
        w.setCreatedAt(createdAt);
        w.setOwnerId(ownerId);
        w.setPlan(plan);
        w.setBillingCycle(cycle);
        w.setAutoRenew(autoRenew);
        w.setBillingEmail(billingEmail);
        return w;
    }

    private void seedMembers() {
        memberRepo.saveAll(List.of(
                member("mem-101", "workspace-1", "user-1", "Alex Rivera", "alex@acme.io", "AR",
                        "VP of Product & Engineering", "Leadership", WorkspaceRole.OWNER, MemberStatus.ACTIVE, 40, "2026-01-15"),
                member("mem-102", "workspace-1", null, "Maya Chen", "maya.chen@acme.io", "MC",
                        "Staff Backend Architect", "Engineering", WorkspaceRole.ADMIN, MemberStatus.ACTIVE, 40, "2026-01-22"),
                member("mem-103", "workspace-1", null, "Liam O'Connor", "liam@acme.io", "LO",
                        "Senior Frontend Engineer", "Engineering", WorkspaceRole.MEMBER, MemberStatus.ACTIVE, 38, "2026-02-04"),
                member("mem-104", "workspace-1", null, "Sofia Patel", "sofia.patel@acme.io", "SP",
                        "Lead Product Designer", "Design", WorkspaceRole.MEMBER, MemberStatus.ACTIVE, 35, "2026-02-19"),
                member("mem-105", "workspace-1", null, "Noah Brooks", "noah.brooks@acme.io", "NB",
                        "QA Automation Lead", "Quality", WorkspaceRole.MEMBER, MemberStatus.ACTIVE, 40, "2026-03-11"),
                member("mem-106", "workspace-1", null, "Elena Rostova", "elena@acme.io", "ER",
                        "Security Engineer", "Security", WorkspaceRole.ADMIN, MemberStatus.INVITED, 40, "2026-12-01"),

                member("mem-201", "workspace-2", null, "Marcus Vance", "marcus@nimbus.dev", "MV",
                        "Head of Platform", "Infrastructure", WorkspaceRole.OWNER, MemberStatus.ACTIVE, 40, "2026-02-18"),
                member("mem-202", "workspace-2", "user-1", "Alex Rivera", "alex@acme.io", "AR",
                        "Principal Systems Advisor", "Architecture", WorkspaceRole.ADMIN, MemberStatus.ACTIVE, 32, "2026-02-20"),
                member("mem-203", "workspace-2", null, "Hannah Kim", "hannah@nimbus.dev", "HK",
                        "SRE Engineer", "Infrastructure", WorkspaceRole.MEMBER, MemberStatus.ACTIVE, 40, "2026-03-05"),

                member("mem-301", "workspace-3", null, "Clara Jensen", "clara@horizondesign.co", "CJ",
                        "Design Director", "Design", WorkspaceRole.OWNER, MemberStatus.ACTIVE, 40, "2026-04-10"),
                member("mem-302", "workspace-3", "user-1", "Alex Rivera", "alex@acme.io", "AR",
                        "Frontend Accessibility Reviewer", "Engineering", WorkspaceRole.MEMBER, MemberStatus.ACTIVE, 20, "2026-05-01"),

                member("mem-401", "workspace-4", "user-2", "Priya Nair", "priya@stellar.dev", "PN",
                        "Founder & CTO", "Executive", WorkspaceRole.OWNER, MemberStatus.ACTIVE, 45, "2026-03-02"),
                member("mem-402", "workspace-4", null, "Devon Carter", "devon@stellar.dev", "DC",
                        "Data Pipeline Engineer", "Data", WorkspaceRole.ADMIN, MemberStatus.ACTIVE, 40, "2026-03-14")
        ));
    }

    private TeamMember member(String id, String wsId, String userId, String name, String email, String initials,
                              String title, String dept, WorkspaceRole role, MemberStatus status, int cap, String joinedAt) {
        TeamMember m = new TeamMember();
        m.setId(id);
        m.setWorkspaceId(wsId);
        m.setUserId(userId);
        m.setName(name);
        m.setEmail(email);
        m.setAvatarInitials(initials);
        m.setJobTitle(title);
        m.setDepartment(dept);
        m.setRole(role);
        m.setStatus(status);
        m.setCapacityHoursPerWeek(cap);
        m.setJoinedAt(joinedAt);
        return m;
    }

    private void seedProjects() {
        projectRepo.saveAll(List.of(
                proj("proj-101", "workspace-1", "ACME", "Customer Billing & Metering v2",
                        "Overhaul multi-tenant subscription metering, invoice PDF generation, and Stripe webhook resilience.",
                        ProjectStatus.ACTIVE, PriorityLevel.CRITICAL, "2026-10-15", "2026-12-22",
                        "mem-101", List.of("mem-101", "mem-102", "mem-103", "mem-105"),
                        List.of("Billing", "Backend", "Q4-OKR"), "2026-10-14T10:00:00Z", "2026-12-08T15:30:00Z"),
                proj("proj-102", "workspace-1", "PORT", "Enterprise Client Portal Redesign",
                        "Modernize onboarding wizard, tenant RBAC screens, and WCAG AA accessibility compliance across core views.",
                        ProjectStatus.ACTIVE, PriorityLevel.HIGH, "2026-11-01", "2027-01-15",
                        "mem-104", List.of("mem-101", "mem-103", "mem-104", "mem-105"),
                        List.of("UX", "Frontend", "Accessibility"), "2026-10-28T09:15:00Z", "2026-12-09T11:20:00Z"),
                proj("proj-103", "workspace-1", "AUTH", "SSO & SAML 2.0 Identity Bridge",
                        "Add Okta and Azure AD SAML federation with SCIM directory provisioning for Enterprise workspaces.",
                        ProjectStatus.PLANNING, PriorityLevel.HIGH, "2026-12-05", "2027-02-10",
                        "mem-102", List.of("mem-101", "mem-102", "mem-106"),
                        List.of("Security", "Enterprise", "Auth"), "2026-12-01T14:00:00Z", "2026-12-07T08:45:00Z"),
                proj("proj-104", "workspace-1", "PERF", "PostgreSQL Read-Replica Migration",
                        "Split analytical reporting queries onto dedicated read replicas to keep transactional latency under 35ms.",
                        ProjectStatus.COMPLETED, PriorityLevel.MEDIUM, "2026-08-10", "2026-11-20",
                        "mem-102", List.of("mem-102", "mem-105"),
                        List.of("Database", "Performance"), "2026-08-05T10:00:00Z", "2026-11-19T18:00:00Z"),
                proj("proj-105", "workspace-1", "MOBI", "Mobile Push Notification Gateway",
                        "Unified FCM and APNs notification pipeline with user-level quiet hours and digest batching.",
                        ProjectStatus.ON_HOLD, PriorityLevel.LOW, "2026-11-10", "2027-01-30",
                        "mem-103", List.of("mem-103", "mem-104"),
                        List.of("Mobile", "Notifications"), "2026-11-08T12:00:00Z", "2026-12-02T16:10:00Z"),

                proj("proj-201", "workspace-2", "EDGE", "Zero-Downtime API Gateway Mesh",
                        "Roll out Envoy-based rate limiting and JWT edge validation across US and EU regions.",
                        ProjectStatus.ACTIVE, PriorityLevel.CRITICAL, "2026-10-20", "2026-12-28",
                        "mem-201", List.of("mem-201", "mem-202", "mem-203"),
                        List.of("Gateway", "Edge", "SLA"), "2026-10-18T08:00:00Z", "2026-12-09T09:00:00Z"),
                proj("proj-202", "workspace-2", "OTEL", "OpenTelemetry Trace Correlation",
                        "Standardize tenantId trace attributes across Spring Boot microservices and Grafana Tempo.",
                        ProjectStatus.COMPLETED, PriorityLevel.HIGH, "2026-09-01", "2026-11-15",
                        "mem-202", List.of("mem-202", "mem-203"),
                        List.of("Observability", "Spring Boot"), "2026-08-29T10:00:00Z", "2026-11-14T16:00:00Z"),

                proj("proj-301", "workspace-3", "DSGN", "Tokenized UI Component Library v3",
                        "Unify dark-mode CSS variables, motion tokens, and Figma Code Connect documentation.",
                        ProjectStatus.ACTIVE, PriorityLevel.HIGH, "2026-11-05", "2026-12-24",
                        "mem-301", List.of("mem-301", "mem-302"),
                        List.of("Design System", "Tokens"), "2026-11-02T11:00:00Z", "2026-12-08T14:30:00Z"),

                proj("proj-401", "workspace-4", "STLR", "Real-Time Warehouse Connector",
                        "Incremental CDC ingestion from Snowflake and BigQuery into Stellar customer dashboards.",
                        ProjectStatus.ACTIVE, PriorityLevel.HIGH, "2026-11-01", "2026-12-29",
                        "mem-401", List.of("mem-401", "mem-402"),
                        List.of("ETL", "Snowflake"), "2026-10-30T10:00:00Z", "2026-12-09T10:00:00Z")
        ));
    }

    private Project proj(String id, String wsId, String key, String name, String desc, ProjectStatus status,
                         PriorityLevel priority, String start, String deadline, String managerId,
                         List<String> memberIds, List<String> tags, String createdAt, String updatedAt) {
        Project p = new Project();
        p.setId(id);
        p.setWorkspaceId(wsId);
        p.setKey(key);
        p.setName(name);
        p.setDescription(desc);
        p.setStatus(status);
        p.setPriority(priority);
        p.setStartDate(start);
        p.setDeadline(deadline);
        p.setManagerId(managerId);
        p.setMemberIds(memberIds);
        p.setTags(tags);
        p.setCreatedAt(createdAt);
        p.setUpdatedAt(updatedAt);
        return p;
    }

    private void seedTasks() {
        taskRepo.saveAll(List.of(
                task("task-101", "workspace-1", "proj-101", "ACME-101",
                        "Implement idempotent Stripe webhook processor",
                        "Ensure duplicate webhook deliveries do not double-credit tenant invoices by persisting event IDs in SQLite/PostgreSQL.",
                        TaskStatus.IN_PROGRESS, PriorityLevel.CRITICAL, "mem-102", "mem-101",
                        "2026-12-01", "2026-12-13", List.of("Backend", "Payments"),
                        List.of(
                                new TaskSubtask("sub-1", "Create webhook_events deduplication table", true, 0),
                                new TaskSubtask("sub-2", "Add signature verification middleware", true, 1),
                                new TaskSubtask("sub-3", "Write integration tests for retry storms", false, 2)
                        ), 0, 14, "2026-12-01T09:00:00Z", "2026-12-09T14:20:00Z"),
                task("task-102", "workspace-1", "proj-101", "ACME-102",
                        "Fix usage proration rounding discrepancy on yearly downgrades",
                        "Customers switching from Yearly Enterprise to Monthly Pro saw a 1-cent rounding drift in preview quotes.",
                        TaskStatus.TODO, PriorityLevel.HIGH, "mem-101", "mem-102",
                        "2026-11-28", "2026-12-06", List.of("Bug", "Billing"),
                        List.of(
                                new TaskSubtask("sub-4", "Reproduce rounding edge case in unit test", true, 0),
                                new TaskSubtask("sub-5", "Switch proration math to BigDecimal half-even", false, 1)
                        ), 0, 6, "2026-11-28T11:00:00Z", "2026-12-05T17:00:00Z"),
                task("task-103", "workspace-1", "proj-101", "ACME-103",
                        "Design invoice history table & CSV export action",
                        "Add downloadable CSV and printable invoice drawer in workspace billing preferences.",
                        TaskStatus.IN_REVIEW, PriorityLevel.MEDIUM, "mem-103", "mem-101",
                        "2026-12-02", "2026-12-12", List.of("Frontend", "Billing"),
                        List.of(
                                new TaskSubtask("sub-6", "Build invoice list table component", true, 0),
                                new TaskSubtask("sub-7", "Wire CSV export formatter", true, 1)
                        ), 0, 8, "2026-12-02T10:15:00Z", "2026-12-09T16:45:00Z"),
                task("task-104", "workspace-1", "proj-101", "ACME-104",
                        "Migrate tenant quota counters to Redis sliding window",
                        "Track active seats and project limits with sub-millisecond reads during workspace switches.",
                        TaskStatus.COMPLETED, PriorityLevel.HIGH, "mem-102", "mem-101",
                        "2026-11-10", "2026-11-28", List.of("Performance", "Redis"),
                        List.of(
                                new TaskSubtask("sub-8", "Provision Redis cluster key prefixing", true, 0),
                                new TaskSubtask("sub-9", "Benchmark 10k concurrent checks", true, 1)
                        ), 0, 12, "2026-11-10T08:30:00Z", "2026-11-27T19:00:00Z"),
                task("task-105", "workspace-1", "proj-102", "PORT-201",
                        "Audit keyboard navigation on Kanban board & modals",
                        "Ensure full focus trapping, Escape dismissal, and arrow-key announcements for screen readers.",
                        TaskStatus.IN_PROGRESS, PriorityLevel.HIGH, "mem-104", "mem-101",
                        "2026-12-03", "2026-12-16", List.of("Accessibility", "UX"),
                        List.of(
                                new TaskSubtask("sub-10", "Verify focus ring contrast in light & dark mode", true, 0),
                                new TaskSubtask("sub-11", "Add ARIA live region for drag-and-drop moves", false, 1)
                        ), 1, 10, "2026-12-03T13:00:00Z", "2026-12-09T10:10:00Z"),
                task("task-106", "workspace-1", "proj-102", "PORT-202",
                        "Build interactive workspace switcher & onboarding checklist",
                        "Allow newly registered users to spin up their first tenant and invite teammates in under 60 seconds.",
                        TaskStatus.COMPLETED, PriorityLevel.MEDIUM, "mem-103", "mem-104",
                        "2026-11-15", "2026-12-01", List.of("Frontend", "Onboarding"),
                        List.of(
                                new TaskSubtask("sub-12", "Implement workspace card selection grid", true, 0),
                                new TaskSubtask("sub-13", "Add role badges and switcher search", true, 1)
                        ), 1, 9, "2026-11-15T10:00:00Z", "2026-11-30T15:00:00Z"),
                task("task-107", "workspace-1", "proj-102", "PORT-203",
                        "Create automated Playwright smoke suite for RBAC permissions",
                        "Verify Owner, Admin, and Member permissions on project creation, task assignment, and billing routes.",
                        TaskStatus.TODO, PriorityLevel.MEDIUM, "mem-105", "mem-101",
                        "2026-12-04", "2026-12-08", List.of("QA", "Security"),
                        List.of(
                                new TaskSubtask("sub-14", "Add Member role read-only assertions", false, 0),
                                new TaskSubtask("sub-15", "Add Admin billing-edit denial assertions", false, 1)
                        ), 1, 11, "2026-12-04T09:00:00Z", "2026-12-07T12:00:00Z"),
                task("task-108", "workspace-1", "proj-103", "AUTH-301",
                        "Draft SAML metadata XML parser specification",
                        "Document certificate rotation behavior and multi-IdP tenant mapping rules for Spring Security SAML2.",
                        TaskStatus.TODO, PriorityLevel.HIGH, "mem-101", "mem-102",
                        "2026-12-08", "2026-12-19", List.of("Security", "Spec"),
                        List.of(
                                new TaskSubtask("sub-16", "Review Okta & Entra ID metadata payloads", false, 0)
                        ), 2, 8, "2026-12-08T11:30:00Z", "2026-12-09T09:00:00Z"),
                task("task-109", "workspace-1", "proj-104", "PERF-401",
                        "Configure HikariCP read-only connection pool routing",
                        "Route @Transactional(readOnly = true) analytics queries to replica datasource.",
                        TaskStatus.COMPLETED, PriorityLevel.HIGH, "mem-102", "mem-101",
                        "2026-10-01", "2026-10-28", List.of("Database", "Spring Boot"),
                        List.of(
                                new TaskSubtask("sub-17", "Configure AbstractRoutingDataSource", true, 0),
                                new TaskSubtask("sub-18", "Verify p95 query latency under 30ms", true, 1)
                        ), 2, 16, "2026-10-01T08:00:00Z", "2026-10-27T17:30:00Z"),
                task("task-110", "workspace-1", "proj-105", "MOBI-501",
                        "Prototype quiet-hours timezone scheduler",
                        "Defer non-critical task assignment push alerts during recipient local sleep hours.",
                        TaskStatus.IN_REVIEW, PriorityLevel.LOW, "mem-103", "mem-104",
                        "2026-11-20", "2026-12-15", List.of("Notifications", "Backend"),
                        List.of(
                                new TaskSubtask("sub-19", "Normalize IANA timezone offsets", true, 0)
                        ), 1, 7, "2026-11-20T14:00:00Z", "2026-12-06T13:10:00Z"),

                task("task-201", "workspace-2", "proj-201", "EDGE-11",
                        "Configure Envoy JWT claim forwarding for tenantId",
                        "Extract tenantId and workspace role claims at the edge and attach verified headers upstream.",
                        TaskStatus.IN_PROGRESS, PriorityLevel.CRITICAL, "mem-202", "mem-201",
                        "2026-12-01", "2026-12-14", List.of("Security", "Edge"),
                        List.of(
                                new TaskSubtask("sub-201", "Update EnvoyFilter Lua script", true, 0),
                                new TaskSubtask("sub-202", "Load test 5k req/sec throughput", false, 1)
                        ), 0, 10, "2026-12-01T10:00:00Z", "2026-12-09T11:00:00Z"),
                task("task-202", "workspace-2", "proj-201", "EDGE-12",
                        "Set up synthetic latency alerts in eu-central-1",
                        "Alert on p99 edge handshake exceeding 120ms for two consecutive 5-minute windows.",
                        TaskStatus.TODO, PriorityLevel.HIGH, "mem-203", "mem-201",
                        "2026-12-03", "2026-12-18", List.of("SRE", "Observability"),
                        List.of(), 0, 5, "2026-12-03T12:00:00Z", "2026-12-08T16:00:00Z"),
                task("task-203", "workspace-2", "proj-202", "OTEL-08",
                        "Publish Grafana Tempo tenant trace dashboard",
                        "Enable filtering distributed spans by workspaceId and HTTP route.",
                        TaskStatus.COMPLETED, PriorityLevel.MEDIUM, "mem-202", "mem-201",
                        "2026-10-25", "2026-11-12", List.of("Observability"),
                        List.of(new TaskSubtask("sub-203", "Export JSON dashboard template", true, 0)),
                        0, 6, "2026-10-25T09:00:00Z", "2026-11-11T15:00:00Z"),

                task("task-301", "workspace-3", "proj-301", "DSGN-41",
                        "Review contrast ratios for Slate & Indigo dark theme tokens",
                        "Verify all badge and table borders achieve at least 3:1 non-text contrast.",
                        TaskStatus.IN_PROGRESS, PriorityLevel.HIGH, "mem-302", "mem-301",
                        "2026-12-04", "2026-12-17", List.of("Accessibility", "Design System"),
                        List.of(
                                new TaskSubtask("sub-301", "Check primary button hover contrast", true, 0),
                                new TaskSubtask("sub-302", "Document WCAG findings in project discussion", false, 1)
                        ), 0, 4, "2026-12-04T11:00:00Z", "2026-12-09T13:00:00Z"),

                task("task-401", "workspace-4", "proj-401", "STLR-01",
                        "Implement Snowflake incremental watermark cursor",
                        "Persist last synced micro-batch offset per customer data source.",
                        TaskStatus.IN_PROGRESS, PriorityLevel.HIGH, "mem-402", "mem-401",
                        "2026-12-01", "2026-12-15", List.of("Data", "ETL"),
                        List.of(new TaskSubtask("sub-401", "Add checkpoint table schema", true, 0)),
                        0, 12, "2026-12-01T08:00:00Z", "2026-12-09T10:30:00Z"),
                task("task-402", "workspace-4", "proj-401", "STLR-02",
                        "Create customer executive KPI summary export",
                        "Generate scheduled weekly PDF & CSV snapshot for Stellar executive accounts.",
                        TaskStatus.TODO, PriorityLevel.MEDIUM, "mem-401", "mem-401",
                        "2026-12-06", "2026-12-21", List.of("Analytics", "Reporting"),
                        List.of(), 0, 8, "2026-12-06T09:00:00Z", "2026-12-09T09:15:00Z")
        ));
    }

    private Task task(String id, String wsId, String projId, String code, String title, String desc,
                      TaskStatus status, PriorityLevel priority, String assigneeId, String reporterId,
                      String startDate, String dueDate, List<String> labels, List<TaskSubtask> subtasks,
                      int order, int estHours, String createdAt, String updatedAt) {
        Task t = new Task();
        t.setId(id);
        t.setWorkspaceId(wsId);
        t.setProjectId(projId);
        t.setCode(code);
        t.setTitle(title);
        t.setDescription(desc);
        t.setStatus(status);
        t.setPriority(priority);
        t.setAssigneeId(assigneeId);
        t.setReporterId(reporterId);
        t.setStartDate(startDate);
        t.setDueDate(dueDate);
        t.setLabels(labels);
        t.setSubtasks(subtasks);
        t.setOrder(order);
        t.setEstimatedHours(estHours);
        t.setCreatedAt(createdAt);
        t.setUpdatedAt(updatedAt);
        return t;
    }

    private void seedComments() {
        commentRepo.saveAll(List.of(
                comment("com-1", "workspace-1", "task-101", "mem-102", "Maya Chen", "MC",
                        "Webhook signature validation is passing in staging. Adding chaos tests for duplicate event bursts next.",
                        "2026-12-09T14:25:00Z"),
                comment("com-2", "workspace-1", "task-101", "mem-101", "Alex Rivera", "AR",
                        "Great progress! Make sure we log the tenantId alongside the Stripe event ID for fast support lookup.",
                        "2026-12-09T15:10:00Z"),
                comment("com-3", "workspace-1", "task-103", "mem-103", "Liam O'Connor", "LO",
                        "Ready for final UI review — CSV export quotes all fields properly and includes invoice period.",
                        "2026-12-09T16:50:00Z")
        ));
    }

    private TaskComment comment(String id, String wsId, String taskId, String authorId, String authorName,
                                String initials, String content, String createdAt) {
        TaskComment c = new TaskComment();
        c.setId(id);
        c.setWorkspaceId(wsId);
        c.setTaskId(taskId);
        c.setAuthorId(authorId);
        c.setAuthorName(authorName);
        c.setAuthorInitials(initials);
        c.setContent(content);
        c.setCreatedAt(createdAt);
        return c;
    }

    private void seedDiscussions() {
        ProjectDiscussion d1 = new ProjectDiscussion();
        d1.setId("disc-1");
        d1.setWorkspaceId("workspace-1");
        d1.setProjectId("proj-101");
        d1.setAuthorId("mem-101");
        d1.setAuthorName("Alex Rivera");
        d1.setAuthorInitials("AR");
        d1.setTitle("Release readiness checklist for Billing v2 cutover");
        d1.setContent("Before enabling Billing v2 for all tenants on Dec 20, let's confirm zero rounding drift in ACME-102 and validate webhook replay safety in ACME-101.");
        d1.setPinned(true);
        d1.setCreatedAt("2026-12-08T09:30:00Z");

        DiscussionReply r1 = new DiscussionReply();
        r1.setId("rep-1");
        r1.setAuthorId("mem-102");
        r1.setAuthorName("Maya Chen");
        r1.setAuthorInitials("MC");
        r1.setContent("Webhook deduplication table migration is ready for zero-downtime deployment.");
        r1.setCreatedAt("2026-12-09T11:15:00Z");

        DiscussionReply r2 = new DiscussionReply();
        r2.setId("rep-2");
        r2.setAuthorId("mem-105");
        r2.setAuthorName("Noah Brooks");
        r2.setAuthorInitials("NB");
        r2.setContent("Regression suite for invoice PDFs and proration will run tonight.");
        r2.setCreatedAt("2026-12-09T13:40:00Z");

        d1.setReplies(List.of(r1, r2));

        ProjectDiscussion d2 = new ProjectDiscussion();
        d2.setId("disc-2");
        d2.setWorkspaceId("workspace-1");
        d2.setProjectId("proj-102");
        d2.setAuthorId("mem-104");
        d2.setAuthorName("Sofia Patel");
        d2.setAuthorInitials("SP");
        d2.setTitle("Kanban & Task Drawer typography decisions");
        d2.setContent("We standardized card density on 14px body text with tabular numbers for task codes and due dates so scanning across 4 columns stays effortless.");
        d2.setPinned(false);
        d2.setCreatedAt("2026-12-07T16:20:00Z");

        ProjectDiscussion d3 = new ProjectDiscussion();
        d3.setId("disc-3");
        d3.setWorkspaceId("workspace-4");
        d3.setProjectId("proj-401");
        d3.setAuthorId("mem-401");
        d3.setAuthorName("Priya Nair");
        d3.setAuthorInitials("PN");
        d3.setTitle("Snowflake batch window cadence");
        d3.setContent("Let's keep the default sync interval at 5 minutes for Pro tenants and 60 seconds for Enterprise.");
        d3.setPinned(true);
        d3.setCreatedAt("2026-12-08T10:00:00Z");

        discussionRepo.saveAll(List.of(d1, d2, d3));
    }

    private void seedActivities() {
        activityRepo.saveAll(List.of(
                act("act-1", "workspace-1", ActivityEntityType.TASK, "task-103",
                        "ACME-103: Design invoice history table & CSV export action",
                        "moved to In Review", "mem-103", "Liam O'Connor",
                        "Status changed from In Progress to In Review", "2026-12-09T16:45:00Z"),
                act("act-2", "workspace-1", ActivityEntityType.TASK, "task-101",
                        "ACME-101: Implement idempotent Stripe webhook processor",
                        "commented on", "mem-101", "Alex Rivera",
                        "Requested tenantId logging on webhook audit trail", "2026-12-09T15:10:00Z"),
                act("act-3", "workspace-1", ActivityEntityType.MEMBER, "mem-106",
                        "Elena Rostova", "was invited to workspace", "mem-101", "Alex Rivera",
                        "Assigned Admin role in Security department", "2026-12-08T14:00:00Z"),
                act("act-4", "workspace-1", ActivityEntityType.PROJECT, "proj-103",
                        "SSO & SAML 2.0 Identity Bridge", "created project", "mem-102", "Maya Chen",
                        "Target deadline set to Feb 10, 2027", "2026-12-01T14:00:00Z"),
                act("act-5", "workspace-2", ActivityEntityType.TASK, "task-201",
                        "EDGE-11: Configure Envoy JWT claim forwarding", "updated progress on",
                        "mem-202", "Alex Rivera", "Completed EnvoyFilter Lua script subtask", "2026-12-09T11:00:00Z"),
                act("act-6", "workspace-4", ActivityEntityType.TASK, "task-401",
                        "STLR-01: Implement Snowflake incremental watermark cursor", "completed subtask in",
                        "mem-402", "Devon Carter", "Added checkpoint table schema", "2026-12-09T10:30:00Z")
        ));
    }

    private ActivityLog act(String id, String wsId, ActivityEntityType type, String entityId, String entityTitle,
                          String action, String actorId, String actorName, String details, String createdAt) {
        ActivityLog a = new ActivityLog();
        a.setId(id);
        a.setWorkspaceId(wsId);
        a.setEntityType(type);
        a.setEntityId(entityId);
        a.setEntityTitle(entityTitle);
        a.setAction(action);
        a.setActorId(actorId);
        a.setActorName(actorName);
        a.setDetails(details);
        a.setCreatedAt(createdAt);
        return a;
    }

    private void seedNotifications() {
        notificationRepo.saveAll(List.of(
                notif("notif-1", "workspace-1", "user-1", "Task overdue: ACME-102",
                        "Fix usage proration rounding discrepancy was due on Dec 6, 2026.",
                        NotificationType.WARNING, false, "/tasks", "2026-12-10T05:30:00Z"),
                notif("notif-2", "workspace-1", "user-1", "Task ready for review",
                        "Liam O'Connor moved ACME-103 (Invoice history table & CSV export) to In Review.",
                        NotificationType.TASK, false, "/tasks", "2026-12-09T16:46:00Z"),
                notif("notif-3", "workspace-1", "user-1", "New project discussion reply",
                        "Noah Brooks replied to 'Release readiness checklist for Billing v2 cutover'.",
                        NotificationType.MENTION, true, "/projects", "2026-12-09T13:42:00Z"),
                notif("notif-4", "workspace-2", "user-1", "Approaching deadline: EDGE-11",
                        "Envoy JWT claim forwarding is due on Dec 14, 2026.",
                        NotificationType.INFO, false, "/tasks", "2026-12-10T04:00:00Z"),
                notif("notif-5", "workspace-4", "user-2", "Checkpoint migration ready",
                        "Devon Carter updated STLR-01 in Stellar Analytics.",
                        NotificationType.SUCCESS, false, "/tasks", "2026-12-09T10:35:00Z")
        ));
    }

    private AppNotification notif(String id, String wsId, String userId, String title, String message,
                                  NotificationType type, boolean read, String link, String createdAt) {
        AppNotification n = new AppNotification();
        n.setId(id);
        n.setWorkspaceId(wsId);
        n.setUserId(userId);
        n.setTitle(title);
        n.setMessage(message);
        n.setType(type);
        n.setRead(read);
        n.setLink(link);
        n.setCreatedAt(createdAt);
        return n;
    }

    private void seedBilling() {
        invoiceRepo.saveAll(List.of(
                inv("inv-1", "workspace-1", "INV-2026-1201", "2026-12-01", 49, InvoiceStatus.PAID,
                        "Pro Plan (Monthly)", "Dec 1, 2026 – Dec 31, 2026"),
                inv("inv-2", "workspace-1", "INV-2026-1101", "2026-11-01", 49, InvoiceStatus.PAID,
                        "Pro Plan (Monthly)", "Nov 1, 2026 – Nov 30, 2026"),
                inv("inv-3", "workspace-1", "INV-2026-1001", "2026-10-01", 49, InvoiceStatus.PAID,
                        "Pro Plan (Monthly)", "Oct 1, 2026 – Oct 31, 2026"),
                inv("inv-4", "workspace-2", "INV-2026-0218", "2026-02-18", 1490, InvoiceStatus.PAID,
                        "Enterprise Plan (Yearly)", "Feb 18, 2026 – Feb 18, 2027"),
                inv("inv-5", "workspace-4", "INV-2026-1202", "2026-12-02", 49, InvoiceStatus.PAID,
                        "Pro Plan (Monthly)", "Dec 2, 2026 – Jan 1, 2027")
        ));

        paymentMethodRepo.saveAll(List.of(
                pm("pm-1", "workspace-1", "Visa", "4242", "08", "2029", "Alex Rivera", true),
                pm("pm-2", "workspace-2", "Mastercard", "8819", "11", "2028", "Marcus Vance", true),
                pm("pm-3", "workspace-4", "Visa", "1004", "05", "2028", "Priya Nair", true)
        ));
    }

    private BillingInvoice inv(String id, String wsId, String num, String date, double amount,
                               InvoiceStatus status, String planName, String period) {
        BillingInvoice i = new BillingInvoice();
        i.setId(id);
        i.setWorkspaceId(wsId);
        i.setInvoiceNumber(num);
        i.setDate(date);
        i.setAmount(amount);
        i.setStatus(status);
        i.setPlanName(planName);
        i.setPeriod(period);
        return i;
    }

    private PaymentMethod pm(String id, String wsId, String brand, String last4, String expMonth,
                             String expYear, String holder, boolean isDefault) {
        PaymentMethod p = new PaymentMethod();
        p.setId(id);
        p.setWorkspaceId(wsId);
        p.setBrand(brand);
        p.setLast4(last4);
        p.setExpMonth(expMonth);
        p.setExpYear(expYear);
        p.setCardholderName(holder);
        p.setDefault(isDefault);
        return p;
    }
}
