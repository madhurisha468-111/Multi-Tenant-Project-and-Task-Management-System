import { create } from "zustand";
import { persist } from "zustand/middleware";
import { SEED_TENANT_RECORDS } from "../data/mockSeedData";
import type {
  BillingCycle,
  CreateWorkspaceRequest,
  SubscriptionPlanId,
  UpdateWorkspaceRequest,
  Workspace,
  WorkspaceRole,
  WorkspaceTenantRecord,
} from "../features/tenants/types/tenant.types";

interface WorkspaceState {
  /**
   * Internal tenant directory keyed by membership.
   * UI components only read `workspaces`, which is strictly scoped to the logged-in userId.
   * NOTE: Frontend filtering is for UX simulation only; real tenant isolation is enforced by Spring Boot APIs.
   */
  tenantRecords: WorkspaceTenantRecord[];
  currentUserId: string | null;
  workspaces: Workspace[];
  activeWorkspace: Workspace | null;

  syncWorkspacesForUser: (userId: string | null) => void;
  setActiveWorkspace: (id: string) => void;
  addWorkspace: (
    payload: CreateWorkspaceRequest & { ownerId?: string }
  ) => Workspace;
  updateWorkspace: (id: string, updates: UpdateWorkspaceRequest) => void;
  deleteWorkspace: (id: string) => void;
  updateSubscription: (
    id: string,
    updates: {
      plan?: SubscriptionPlanId;
      billingCycle?: BillingCycle;
      autoRenew?: boolean;
      billingEmail?: string;
    }
  ) => void;
  setUserRoleInWorkspace: (
    workspaceId: string,
    userId: string,
    role: WorkspaceRole
  ) => void;
}

function slugify(input: string): string {
  return (
    input
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "workspace"
  );
}

function projectUserWorkspaces(
  records: WorkspaceTenantRecord[],
  userId: string | null
): Workspace[] {
  if (!userId) return [];
  return records
    .filter((rec) => Boolean(rec.memberRoles[userId]))
    .map((rec) => {
      const { memberRoles, ...rest } = rec;
      return {
        ...rest,
        role: memberRoles[userId],
      };
    });
}

export const useWorkspaceStore = create<WorkspaceState>()(
  persist(
    (set, get) => ({
      tenantRecords: SEED_TENANT_RECORDS,
      currentUserId: null,
      workspaces: [],
      activeWorkspace: null,

      syncWorkspacesForUser: (userId) => {
        const scoped = projectUserWorkspaces(get().tenantRecords, userId);
        const currentActiveId = get().activeWorkspace?.id;
        const matchedActive =
          scoped.find((w) => w.id === currentActiveId) ?? scoped[0] ?? null;

        set({
          currentUserId: userId,
          workspaces: scoped,
          activeWorkspace: matchedActive,
        });
      },

      setActiveWorkspace: (id) => {
        const workspace = get().workspaces.find((item) => item.id === id);
        if (workspace) {
          set({ activeWorkspace: workspace });
        }
      },

      addWorkspace: (payload) => {
        const ownerId = payload.ownerId ?? get().currentUserId ?? "user-1";
        const newRecord: WorkspaceTenantRecord = {
          id: `workspace-${crypto.randomUUID().slice(0, 8)}`,
          name: payload.name.trim(),
          slug: slugify(payload.name),
          description: payload.description.trim(),
          industry: payload.industry?.trim() || "Technology",
          timezone: payload.timezone || "UTC",
          createdAt: new Date().toISOString(),
          ownerId,
          plan: "FREE",
          billingCycle: "MONTHLY",
          autoRenew: false,
          billingEmail: "",
          memberRoles: {
            [ownerId]: "OWNER",
          },
        };

        const nextRecords = [...get().tenantRecords, newRecord];
        const scoped = projectUserWorkspaces(nextRecords, get().currentUserId ?? ownerId);
        const createdScoped =
          scoped.find((w) => w.id === newRecord.id) ?? {
            ...newRecord,
            role: "OWNER" as const,
          };

        set({
          tenantRecords: nextRecords,
          workspaces: scoped,
          activeWorkspace: createdScoped,
        });

        return createdScoped;
      },

      updateWorkspace: (id, updates) => {
        const nextRecords = get().tenantRecords.map((rec) =>
          rec.id === id
            ? {
                ...rec,
                name: updates.name.trim(),
                slug: updates.slug ? slugify(updates.slug) : rec.slug,
                description: updates.description.trim(),
                industry: updates.industry ?? rec.industry,
                timezone: updates.timezone ?? rec.timezone,
                billingEmail: updates.billingEmail ?? rec.billingEmail,
              }
            : rec
        );

        const scoped = projectUserWorkspaces(nextRecords, get().currentUserId);
        const activeId = get().activeWorkspace?.id;
        const nextActive =
          scoped.find((w) => w.id === activeId) ?? scoped[0] ?? null;

        set({
          tenantRecords: nextRecords,
          workspaces: scoped,
          activeWorkspace: nextActive,
        });
      },

      deleteWorkspace: (id) => {
        const nextRecords = get().tenantRecords.filter((rec) => rec.id !== id);
        const scoped = projectUserWorkspaces(nextRecords, get().currentUserId);
        const nextActive =
          get().activeWorkspace?.id === id
            ? scoped[0] ?? null
            : scoped.find((w) => w.id === get().activeWorkspace?.id) ??
              scoped[0] ??
              null;

        set({
          tenantRecords: nextRecords,
          workspaces: scoped,
          activeWorkspace: nextActive,
        });
      },

      updateSubscription: (id, updates) => {
        const nextRecords = get().tenantRecords.map((rec) =>
          rec.id === id ? { ...rec, ...updates } : rec
        );
        const scoped = projectUserWorkspaces(nextRecords, get().currentUserId);
        const activeId = get().activeWorkspace?.id;

        set({
          tenantRecords: nextRecords,
          workspaces: scoped,
          activeWorkspace:
            scoped.find((w) => w.id === activeId) ?? scoped[0] ?? null,
        });
      },

      setUserRoleInWorkspace: (workspaceId, userId, role) => {
        const nextRecords = get().tenantRecords.map((rec) =>
          rec.id === workspaceId
            ? {
                ...rec,
                memberRoles: { ...rec.memberRoles, [userId]: role },
              }
            : rec
        );
        const scoped = projectUserWorkspaces(nextRecords, get().currentUserId);
        const activeId = get().activeWorkspace?.id;

        set({
          tenantRecords: nextRecords,
          workspaces: scoped,
          activeWorkspace:
            scoped.find((w) => w.id === activeId) ?? scoped[0] ?? null,
        });
      },
    }),
    {
      name: "workspace-storage-v2",
    }
  )
);
