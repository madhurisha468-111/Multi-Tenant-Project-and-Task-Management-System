export type WorkspaceRole = "OWNER" | "ADMIN" | "MEMBER";

export type SubscriptionPlanId = "FREE" | "PRO" | "ENTERPRISE";
export type BillingCycle = "MONTHLY" | "YEARLY";

export interface Workspace {
  id: string;
  name: string;
  slug: string;
  description: string;
  industry: string;
  timezone: string;
  createdAt: string;
  ownerId: string;
  role: WorkspaceRole;
  plan: SubscriptionPlanId;
  billingCycle: BillingCycle;
  autoRenew: boolean;
  billingEmail: string;
}

export interface WorkspaceTenantRecord extends Omit<Workspace, "role"> {
  memberRoles: Record<string, WorkspaceRole>;
}

export interface CreateWorkspaceRequest {
  name: string;
  description: string;
  industry?: string;
  timezone?: string;
}

export interface UpdateWorkspaceRequest {
  name: string;
  slug?: string;
  description: string;
  industry?: string;
  timezone?: string;
  billingEmail?: string;
}
