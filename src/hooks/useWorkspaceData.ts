import { useMemo } from "react";
import { useAppDataStore } from "../stores/appDataStore";
import { useAuthStore } from "../stores/authStore";
import { useWorkspaceStore } from "../stores/workspaceStore";

/**
 * Provides active-workspace-scoped entities and current user context.
 * All filtering is keyed strictly by activeWorkspace.id and logged-in userId.
 */
export function useWorkspaceData() {
  const user = useAuthStore((s) => s.user);
  const activeWorkspace = useWorkspaceStore((s) => s.activeWorkspace);
  const workspaceId = activeWorkspace?.id ?? "";

  const allProjects = useAppDataStore((s) => s.projects);
  const allTasks = useAppDataStore((s) => s.tasks);
  const allMembers = useAppDataStore((s) => s.members);
  const allComments = useAppDataStore((s) => s.comments);
  const allDiscussions = useAppDataStore((s) => s.discussions);
  const allActivities = useAppDataStore((s) => s.activities);
  const allNotifications = useAppDataStore((s) => s.notifications);
  const allInvoices = useAppDataStore((s) => s.invoices);
  const allPaymentMethods = useAppDataStore((s) => s.paymentMethods);

  return useMemo(() => {
    const projects = allProjects.filter((p) => p.workspaceId === workspaceId);
    const tasks = allTasks.filter((t) => t.workspaceId === workspaceId);
    const members = allMembers.filter((m) => m.workspaceId === workspaceId);
    const comments = allComments.filter((c) => c.workspaceId === workspaceId);
    const discussions = allDiscussions.filter((d) => d.workspaceId === workspaceId);
    const activities = allActivities.filter((a) => a.workspaceId === workspaceId);
    const notifications = allNotifications.filter(
      (n) => n.workspaceId === workspaceId && n.userId === user?.id
    );
    const invoices = allInvoices.filter((i) => i.workspaceId === workspaceId);
    const paymentMethods = allPaymentMethods.filter(
      (pm) => pm.workspaceId === workspaceId
    );

    const currentMember =
      members.find((m) => m.userId === user?.id) ??
      members.find((m) => m.email.toLowerCase() === user?.email.toLowerCase()) ??
      null;

    return {
      user,
      activeWorkspace,
      workspaceId,
      currentMember,
      projects,
      tasks,
      members,
      comments,
      discussions,
      activities,
      notifications,
      unreadNotificationsCount: notifications.filter((n) => !n.read).length,
      invoices,
      paymentMethods,
    };
  }, [
    user,
    activeWorkspace,
    workspaceId,
    allProjects,
    allTasks,
    allMembers,
    allComments,
    allDiscussions,
    allActivities,
    allNotifications,
    allInvoices,
    allPaymentMethods,
  ]);
}

