import type { BillingCycle, SubscriptionPlanId } from "../features/tenants/types/tenant.types";

export interface SubscriptionPlan {
  id: SubscriptionPlanId;
  name: string;
  tagline: string;
  monthlyPrice: number;
  yearlyPrice: number;
  maxMembers: number | "Unlimited";
  maxProjects: number | "Unlimited";
  storageGb: number;
  features: string[];
  highlighted?: boolean;
}

export const SUBSCRIPTION_PLANS: SubscriptionPlan[] = [
  {
    id: "FREE",
    name: "Starter",
    tagline: "For small teams getting organized",
    monthlyPrice: 0,
    yearlyPrice: 0,
    maxMembers: 5,
    maxProjects: 3,
    storageGb: 5,
    features: [
      "Up to 5 team members",
      "Up to 3 active projects",
      "Kanban board & task checklists",
      "Basic workspace activity log",
    ],
  },
  {
    id: "PRO",
    name: "Pro",
    tagline: "For growing product & engineering teams",
    monthlyPrice: 49,
    yearlyPrice: 470,
    maxMembers: 25,
    maxProjects: 25,
    storageGb: 100,
    highlighted: true,
    features: [
      "Up to 25 team members",
      "Up to 25 concurrent projects",
      "Advanced reports & CSV exports",
      "AI task breakdown & risk insights",
      "Role-based access control",
    ],
  },
  {
    id: "ENTERPRISE",
    name: "Enterprise",
    tagline: "For multi-department scale & compliance",
    monthlyPrice: 149,
    yearlyPrice: 1490,
    maxMembers: "Unlimited",
    maxProjects: "Unlimited",
    storageGb: 1000,
    features: [
      "Unlimited team members & projects",
      "SAML 2.0 SSO & audit retention",
      "Dedicated SLA & priority support",
      "Custom security policies & webhooks",
      "Full AI workspace intelligence",
    ],
  },
];

export function getPlanById(id: SubscriptionPlanId): SubscriptionPlan {
  return SUBSCRIPTION_PLANS.find((p) => p.id === id) ?? SUBSCRIPTION_PLANS[0];
}

export function getPlanPrice(plan: SubscriptionPlan, cycle: BillingCycle): number {
  return cycle === "YEARLY" ? plan.yearlyPrice : plan.monthlyPrice;
}

