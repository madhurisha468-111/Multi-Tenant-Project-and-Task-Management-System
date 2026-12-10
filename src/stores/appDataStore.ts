import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  SEED_ACTIVITIES,
  SEED_COMMENTS,
  SEED_DISCUSSIONS,
  SEED_INVOICES,
  SEED_MEMBERS,
  SEED_NOTIFICATIONS,
  SEED_PAYMENT_METHODS,
  SEED_PROJECTS,
  SEED_TASKS,
} from "../data/mockSeedData";
import type { WorkspaceRole } from "../features/tenants/types/tenant.types";
import type {
  ActivityEntityType,
  ActivityLog,
  AppNotification,
  BillingInvoice,
  NotificationType,
  PaymentMethod,
  PriorityLevel,
  Project,
  ProjectDiscussion,
  ProjectStatus,
  Subtask,
  Task,
  TaskComment,
  TaskStatus,
  TeamMember,
} from "../types/domain.types";

interface CreateProjectInput {
  workspaceId: string;
  key: string;
  name: string;
  description: string;
  status: ProjectStatus;
  priority: PriorityLevel;
  startDate: string;
  deadline: string;
  managerId: string;
  memberIds: string[];
  tags: string[];
}

interface CreateTaskInput {
  workspaceId: string;
  projectId: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: PriorityLevel;
  assigneeId: string | null;
  reporterId: string;
  startDate: string;
  dueDate: string;
  labels: string[];
  subtasks: Subtask[];
  estimatedHours: number;
}

interface InviteMemberInput {
  workspaceId: string;
  name: string;
  email: string;
  jobTitle: string;
  department: string;
  role: WorkspaceRole;
  capacityHoursPerWeek: number;
}

interface AppDataState {
  projects: Project[];
  tasks: Task[];
  members: TeamMember[];
  comments: TaskComment[];
  discussions: ProjectDiscussion[];
  activities: ActivityLog[];
  notifications: AppNotification[];
  invoices: BillingInvoice[];
  paymentMethods: PaymentMethod[];

  // Seed / tenant bootstrap
  ensureWorkspaceOwnerMember: (
    workspaceId: string,
    owner: { userId: string; name: string; email: string; avatarInitials: string; jobTitle: string }
  ) => void;

  // Projects
  createProject: (input: CreateProjectInput, actorName: string, actorId: string) => Project;
  updateProject: (id: string, updates: Partial<Project>, actorName: string, actorId: string) => void;
  deleteProject: (id: string, actorName: string, actorId: string) => void;

  // Tasks
  createTask: (input: CreateTaskInput, actorName: string, actorId: string, notifyUserId?: string) => Task;
  updateTask: (id: string, updates: Partial<Task>, actorName: string, actorId: string) => void;
  moveTaskStatus: (taskId: string, newStatus: TaskStatus, newOrder: number, actorName: string, actorId: string) => void;
  toggleSubtask: (taskId: string, subtaskId: string, actorName: string, actorId: string) => void;
  deleteTask: (id: string, actorName: string, actorId: string) => void;

  // Comments & Discussions
  addTaskComment: (
    payload: { workspaceId: string; taskId: string; authorId: string; authorName: string; authorInitials: string; content: string }
  ) => void;
  addProjectDiscussion: (
    payload: { workspaceId: string; projectId: string; authorId: string; authorName: string; authorInitials: string; title: string; content: string }
  ) => void;
  addDiscussionReply: (
    discussionId: string,
    reply: { authorId: string; authorName: string; authorInitials: string; content: string }
  ) => void;
  togglePinDiscussion: (discussionId: string) => void;

  // Team Members
  inviteMember: (input: InviteMemberInput, actorName: string, actorId: string) => TeamMember;
  updateMember: (id: string, updates: Partial<TeamMember>, actorName: string, actorId: string) => void;
  removeMember: (id: string, actorName: string, actorId: string) => void;

  // Notifications
  pushNotification: (payload: {
    workspaceId: string;
    userId: string;
    title: string;
    message: string;
    type: NotificationType;
    link: string;
  }) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: (workspaceId: string, userId: string) => void;
  deleteNotification: (id: string) => void;

  // Billing
  addInvoice: (invoice: Omit<BillingInvoice, "id">) => void;
  addPaymentMethod: (pm: Omit<PaymentMethod, "id">) => void;
  setDefaultPaymentMethod: (workspaceId: string, id: string) => void;
  removePaymentMethod: (id: string) => void;

  // Activity helper
  logActivity: (entry: {
    workspaceId: string;
    entityType: ActivityEntityType;
    entityId: string;
    entityTitle: string;
    action: string;
    actorId: string;
    actorName: string;
    details: string;
  }) => void;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "TM";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export const useAppDataStore = create<AppDataState>()(
  persist(
    (set, get) => ({
      projects: SEED_PROJECTS,
      tasks: SEED_TASKS,
      members: SEED_MEMBERS,
      comments: SEED_COMMENTS,
      discussions: SEED_DISCUSSIONS,
      activities: SEED_ACTIVITIES,
      notifications: SEED_NOTIFICATIONS,
      invoices: SEED_INVOICES,
      paymentMethods: SEED_PAYMENT_METHODS,

      ensureWorkspaceOwnerMember: (workspaceId, owner) => {
        const exists = get().members.some(
          (m) => m.workspaceId === workspaceId && m.userId === owner.userId
        );
        if (exists) return;

        const newMember: TeamMember = {
          id: `mem-${crypto.randomUUID().slice(0, 8)}`,
          workspaceId,
          userId: owner.userId,
          name: owner.name,
          email: owner.email,
          avatarInitials: owner.avatarInitials,
          jobTitle: owner.jobTitle || "Workspace Owner",
          department: "Leadership",
          role: "OWNER",
          status: "ACTIVE",
          capacityHoursPerWeek: 40,
          joinedAt: new Date().toISOString().slice(0, 10),
        };

        set((state) => ({
          members: [...state.members, newMember],
          activities: [
            {
              id: `act-${crypto.randomUUID().slice(0, 8)}`,
              workspaceId,
              entityType: "WORKSPACE",
              entityId: workspaceId,
              entityTitle: "Workspace initialized",
              action: "created workspace",
              actorId: newMember.id,
              actorName: owner.name,
              details: "Initial tenant environment provisioned",
              createdAt: new Date().toISOString(),
            },
            ...state.activities,
          ],
        }));
      },

      createProject: (input, actorName, actorId) => {
        const now = new Date().toISOString();
        const project: Project = {
          ...input,
          id: `proj-${crypto.randomUUID().slice(0, 8)}`,
          key: input.key.toUpperCase(),
          createdAt: now,
          updatedAt: now,
        };

        set((state) => ({
          projects: [project, ...state.projects],
        }));

        get().logActivity({
          workspaceId: input.workspaceId,
          entityType: "PROJECT",
          entityId: project.id,
          entityTitle: project.name,
          action: "created project",
          actorId,
          actorName,
          details: `Key ${project.key} • Priority ${project.priority}`,
        });

        return project;
      },

      updateProject: (id, updates, actorName, actorId) => {
        const existing = get().projects.find((p) => p.id === id);
        if (!existing) return;

        const updated: Project = {
          ...existing,
          ...updates,
          updatedAt: new Date().toISOString(),
        };

        set((state) => ({
          projects: state.projects.map((p) => (p.id === id ? updated : p)),
        }));

        get().logActivity({
          workspaceId: existing.workspaceId,
          entityType: "PROJECT",
          entityId: id,
          entityTitle: updated.name,
          action: "updated project",
          actorId,
          actorName,
          details: `Status: ${updated.status} • Priority: ${updated.priority}`,
        });
      },

      deleteProject: (id, actorName, actorId) => {
        const existing = get().projects.find((p) => p.id === id);
        if (!existing) return;

        set((state) => ({
          projects: state.projects.filter((p) => p.id !== id),
          tasks: state.tasks.filter((t) => t.projectId !== id),
          discussions: state.discussions.filter((d) => d.projectId !== id),
        }));

        get().logActivity({
          workspaceId: existing.workspaceId,
          entityType: "PROJECT",
          entityId: id,
          entityTitle: existing.name,
          action: "deleted project",
          actorId,
          actorName,
          details: `Removed project ${existing.key} and its associated tasks`,
        });
      },

      createTask: (input, actorName, actorId, notifyUserId) => {
        const now = new Date().toISOString();
        const project = get().projects.find((p) => p.id === input.projectId);
        const prefix = project?.key || "TSK";
        const projectTaskCount =
          get().tasks.filter((t) => t.projectId === input.projectId).length + 101;
        const columnTasks = get().tasks.filter(
          (t) => t.workspaceId === input.workspaceId && t.status === input.status
        );

        const task: Task = {
          ...input,
          id: `task-${crypto.randomUUID().slice(0, 8)}`,
          code: `${prefix}-${projectTaskCount}`,
          order: columnTasks.length,
          createdAt: now,
          updatedAt: now,
        };

        set((state) => ({
          tasks: [task, ...state.tasks],
        }));

        get().logActivity({
          workspaceId: input.workspaceId,
          entityType: "TASK",
          entityId: task.id,
          entityTitle: `${task.code}: ${task.title}`,
          action: "created task",
          actorId,
          actorName,
          details: `Priority ${task.priority} • Due ${task.dueDate}`,
        });

        if (notifyUserId) {
          get().pushNotification({
            workspaceId: input.workspaceId,
            userId: notifyUserId,
            title: `New task created: ${task.code}`,
            message: `${actorName} created "${task.title}"`,
            type: "TASK",
            link: "/tasks",
          });
        }

        return task;
      },

      updateTask: (id, updates, actorName, actorId) => {
        const existing = get().tasks.find((t) => t.id === id);
        if (!existing) return;

        const updated: Task = {
          ...existing,
          ...updates,
          updatedAt: new Date().toISOString(),
        };

        set((state) => ({
          tasks: state.tasks.map((t) => (t.id === id ? updated : t)),
        }));

        const statusChanged =
          updates.status && updates.status !== existing.status;

        get().logActivity({
          workspaceId: existing.workspaceId,
          entityType: "TASK",
          entityId: id,
          entityTitle: `${updated.code}: ${updated.title}`,
          action: statusChanged ? `moved to ${updates.status}` : "updated task",
          actorId,
          actorName,
          details: statusChanged
            ? `Status changed from ${existing.status} to ${updates.status}`
            : `Updated task details (${updated.priority} priority)`,
        });
      },

      moveTaskStatus: (taskId, newStatus, newOrder, actorName, actorId) => {
        const existing = get().tasks.find((t) => t.id === taskId);
        if (!existing) return;

        const statusChanged = existing.status !== newStatus;

        set((state) => ({
          tasks: state.tasks.map((t) =>
            t.id === taskId
              ? {
                  ...t,
                  status: newStatus,
                  order: newOrder,
                  updatedAt: new Date().toISOString(),
                }
              : t
          ),
        }));

        if (statusChanged) {
          get().logActivity({
            workspaceId: existing.workspaceId,
            entityType: "TASK",
            entityId: taskId,
            entityTitle: `${existing.code}: ${existing.title}`,
            action: `moved to ${newStatus.replace("_", " ")}`,
            actorId,
            actorName,
            details: `Kanban drag-and-drop status update`,
          });
        }
      },

      toggleSubtask: (taskId, subtaskId, actorName, actorId) => {
        const existing = get().tasks.find((t) => t.id === taskId);
        if (!existing) return;

        const targetSub = existing.subtasks.find((s) => s.id === subtaskId);
        const nextSubtasks = existing.subtasks.map((s) =>
          s.id === subtaskId ? { ...s, completed: !s.completed } : s
        );

        set((state) => ({
          tasks: state.tasks.map((t) =>
            t.id === taskId
              ? { ...t, subtasks: nextSubtasks, updatedAt: new Date().toISOString() }
              : t
          ),
        }));

        if (targetSub) {
          get().logActivity({
            workspaceId: existing.workspaceId,
            entityType: "TASK",
            entityId: taskId,
            entityTitle: `${existing.code}: ${existing.title}`,
            action: targetSub.completed ? "reopened subtask" : "completed subtask",
            actorId,
            actorName,
            details: targetSub.title,
          });
        }
      },

      deleteTask: (id, actorName, actorId) => {
        const existing = get().tasks.find((t) => t.id === id);
        if (!existing) return;

        set((state) => ({
          tasks: state.tasks.filter((t) => t.id !== id),
          comments: state.comments.filter((c) => c.taskId !== id),
        }));

        get().logActivity({
          workspaceId: existing.workspaceId,
          entityType: "TASK",
          entityId: id,
          entityTitle: `${existing.code}: ${existing.title}`,
          action: "deleted task",
          actorId,
          actorName,
          details: "Removed task from workspace",
        });
      },

      addTaskComment: ({
        workspaceId,
        taskId,
        authorId,
        authorName,
        authorInitials,
        content,
      }) => {
        const comment: TaskComment = {
          id: `com-${crypto.randomUUID().slice(0, 8)}`,
          workspaceId,
          taskId,
          authorId,
          authorName,
          authorInitials,
          content: content.trim(),
          createdAt: new Date().toISOString(),
        };

        const task = get().tasks.find((t) => t.id === taskId);

        set((state) => ({
          comments: [...state.comments, comment],
        }));

        if (task) {
          get().logActivity({
            workspaceId,
            entityType: "TASK",
            entityId: taskId,
            entityTitle: `${task.code}: ${task.title}`,
            action: "commented on",
            actorId: authorId,
            actorName: authorName,
            details: content.trim().slice(0, 90),
          });
        }
      },

      addProjectDiscussion: ({
        workspaceId,
        projectId,
        authorId,
        authorName,
        authorInitials,
        title,
        content,
      }) => {
        const discussion: ProjectDiscussion = {
          id: `disc-${crypto.randomUUID().slice(0, 8)}`,
          workspaceId,
          projectId,
          authorId,
          authorName,
          authorInitials,
          title: title.trim(),
          content: content.trim(),
          pinned: false,
          replies: [],
          createdAt: new Date().toISOString(),
        };

        set((state) => ({
          discussions: [discussion, ...state.discussions],
        }));

        get().logActivity({
          workspaceId,
          entityType: "PROJECT",
          entityId: projectId,
          entityTitle: title.trim(),
          action: "started discussion",
          actorId: authorId,
          actorName: authorName,
          details: content.trim().slice(0, 90),
        });
      },

      addDiscussionReply: (discussionId, reply) => {
        set((state) => ({
          discussions: state.discussions.map((d) =>
            d.id === discussionId
              ? {
                  ...d,
                  replies: [
                    ...d.replies,
                    {
                      id: `rep-${crypto.randomUUID().slice(0, 8)}`,
                      ...reply,
                      content: reply.content.trim(),
                      createdAt: new Date().toISOString(),
                    },
                  ],
                }
              : d
          ),
        }));
      },

      togglePinDiscussion: (discussionId) => {
        set((state) => ({
          discussions: state.discussions.map((d) =>
            d.id === discussionId ? { ...d, pinned: !d.pinned } : d
          ),
        }));
      },

      inviteMember: (input, actorName, actorId) => {
        const member: TeamMember = {
          id: `mem-${crypto.randomUUID().slice(0, 8)}`,
          workspaceId: input.workspaceId,
          userId: null,
          name: input.name.trim(),
          email: input.email.trim().toLowerCase(),
          avatarInitials: getInitials(input.name),
          jobTitle: input.jobTitle.trim(),
          department: input.department.trim(),
          role: input.role,
          status: "INVITED",
          capacityHoursPerWeek: input.capacityHoursPerWeek,
          joinedAt: new Date().toISOString().slice(0, 10),
        };

        set((state) => ({
          members: [...state.members, member],
        }));

        get().logActivity({
          workspaceId: input.workspaceId,
          entityType: "MEMBER",
          entityId: member.id,
          entityTitle: member.name,
          action: "was invited to workspace",
          actorId,
          actorName,
          details: `Role ${member.role} • ${member.department}`,
        });

        return member;
      },

      updateMember: (id, updates, actorName, actorId) => {
        const existing = get().members.find((m) => m.id === id);
        if (!existing) return;

        const nextName = updates.name?.trim() || existing.name;
        const updated: TeamMember = {
          ...existing,
          ...updates,
          name: nextName,
          avatarInitials: getInitials(nextName),
        };

        set((state) => ({
          members: state.members.map((m) => (m.id === id ? updated : m)),
        }));

        get().logActivity({
          workspaceId: existing.workspaceId,
          entityType: "MEMBER",
          entityId: id,
          entityTitle: updated.name,
          action:
            updates.role && updates.role !== existing.role
              ? `role changed to ${updates.role}`
              : "updated member profile",
          actorId,
          actorName,
          details: `${updated.jobTitle} (${updated.department})`,
        });
      },

      removeMember: (id, actorName, actorId) => {
        const existing = get().members.find((m) => m.id === id);
        if (!existing) return;

        set((state) => ({
          members: state.members.filter((m) => m.id !== id),
          tasks: state.tasks.map((t) =>
            t.assigneeId === id ? { ...t, assigneeId: null } : t
          ),
          projects: state.projects.map((p) => ({
            ...p,
            memberIds: p.memberIds.filter((mid) => mid !== id),
          })),
        }));

        get().logActivity({
          workspaceId: existing.workspaceId,
          entityType: "MEMBER",
          entityId: id,
          entityTitle: existing.name,
          action: "removed from workspace",
          actorId,
          actorName,
          details: "Unassigned from active tasks",
        });
      },

      pushNotification: (payload) => {
        const notif: AppNotification = {
          id: `notif-${crypto.randomUUID().slice(0, 8)}`,
          ...payload,
          read: false,
          createdAt: new Date().toISOString(),
        };

        set((state) => ({
          notifications: [notif, ...state.notifications],
        }));
      },

      markNotificationRead: (id) => {
        set((state) => ({
          notifications: state.notifications.map((n) =>
            n.id === id ? { ...n, read: true } : n
          ),
        }));
      },

      markAllNotificationsRead: (workspaceId, userId) => {
        set((state) => ({
          notifications: state.notifications.map((n) =>
            n.workspaceId === workspaceId && n.userId === userId
              ? { ...n, read: true }
              : n
          ),
        }));
      },

      deleteNotification: (id) => {
        set((state) => ({
          notifications: state.notifications.filter((n) => n.id !== id),
        }));
      },

      addInvoice: (invoice) => {
        set((state) => ({
          invoices: [
            { ...invoice, id: `inv-${crypto.randomUUID().slice(0, 8)}` },
            ...state.invoices,
          ],
        }));
      },

      addPaymentMethod: (pm) => {
        const newPm: PaymentMethod = {
          ...pm,
          id: `pm-${crypto.randomUUID().slice(0, 8)}`,
        };
        set((state) => ({
          paymentMethods: [
            ...state.paymentMethods.map((existing) =>
              existing.workspaceId === pm.workspaceId && pm.isDefault
                ? { ...existing, isDefault: false }
                : existing
            ),
            newPm,
          ],
        }));
      },

      setDefaultPaymentMethod: (workspaceId, id) => {
        set((state) => ({
          paymentMethods: state.paymentMethods.map((pm) =>
            pm.workspaceId === workspaceId
              ? { ...pm, isDefault: pm.id === id }
              : pm
          ),
        }));
      },

      removePaymentMethod: (id) => {
        set((state) => ({
          paymentMethods: state.paymentMethods.filter((pm) => pm.id !== id),
        }));
      },

      logActivity: (entry) => {
        const log: ActivityLog = {
          id: `act-${crypto.randomUUID().slice(0, 8)}`,
          ...entry,
          createdAt: new Date().toISOString(),
        };
        set((state) => ({
          activities: [log, ...state.activities],
        }));
      },
    }),
    {
      name: "app-data-storage-v1",
    }
  )
);

