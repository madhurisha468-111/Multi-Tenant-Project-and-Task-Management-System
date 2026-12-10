package com.workspace.saas.dto;

import com.workspace.saas.domain.entity.BillingInvoice;
import com.workspace.saas.domain.entity.PaymentMethod;
import com.workspace.saas.domain.enums.BillingCycle;
import com.workspace.saas.domain.enums.PriorityLevel;
import com.workspace.saas.domain.enums.SubscriptionPlanId;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import java.util.List;
import java.util.Map;

public final class BillingAndAnalyticsDtos {

    private BillingAndAnalyticsDtos() {}

    public record SubscriptionPlanDto(
            SubscriptionPlanId id,
            String name,
            String tagline,
            double monthlyPrice,
            double yearlyPrice,
            Object maxMembers,
            Object maxProjects,
            int storageGb,
            List<String> features,
            boolean highlighted
    ) {}

    public record UpdateSubscriptionRequest(
            SubscriptionPlanId plan,
            BillingCycle billingCycle,
            Boolean autoRenew,
            String billingEmail
    ) {}

    public record AddPaymentMethodRequest(
            @NotBlank String brand,
            @NotBlank @Pattern(regexp = "\\d{4,19}") String cardNumber,
            @NotBlank @Pattern(regexp = "\\d{2}") String expMonth,
            @NotBlank @Pattern(regexp = "\\d{4}") String expYear,
            @NotBlank String cardholderName,
            Boolean isDefault
    ) {}

    public record BillingSummaryDto(
            SubscriptionPlanId plan,
            BillingCycle billingCycle,
            boolean autoRenew,
            String billingEmail,
            long activeMembers,
            long activeProjects,
            SubscriptionPlanDto currentPlanDetails,
            List<BillingInvoice> invoices,
            List<PaymentMethod> paymentMethods
    ) {}

    public record WorkspaceReportDto(
            long totalProjects,
            long totalTasks,
            long completedTasks,
            long overdueTasks,
            int completionRatePercent,
            Map<String, Long> tasksByStatus,
            Map<String, Long> tasksByPriority,
            Map<String, Long> projectsByStatus,
            List<MemberWorkloadDto> memberWorkloads
    ) {}

    public record MemberWorkloadDto(
            String memberId,
            String memberName,
            String department,
            long openTasks,
            long completedTasks,
            int allocatedHours,
            int capacityHoursPerWeek
    ) {}

    public record AiBreakdownRequest(
            @NotBlank String goalTitle,
            String context
    ) {}

    public record AiSubtaskBreakdownDto(
            String title,
            int estimatedHours,
            PriorityLevel priority
    ) {}

    public record AiTaskSuggestionDto(
            String id,
            String title,
            String description,
            PriorityLevel priority,
            int estimatedHours,
            List<String> labels,
            String reason
    ) {}

    public record AiRiskItemDto(
            String id,
            String severity,
            String category,
            String title,
            String impact,
            String mitigation
    ) {}

    public record AiRiskAnalysisDto(
            int riskScore,
            String overallHealth,
            String summary,
            List<AiRiskItemDto> risks
    ) {}

    public record AiProgressInsightDto(
            String id,
            String title,
            String metric,
            String detail
    ) {}

    public record AiSuggestAssigneesRequest(
            @NotBlank String taskTitle,
            List<String> labels
    ) {}

    public record AiAssignmentRecommendationDto(
            String memberId,
            String memberName,
            String avatarInitials,
            String jobTitle,
            int matchScore,
            int activeTasksCount,
            int allocatedHours,
            int capacityHours,
            String reason
    ) {}
}
