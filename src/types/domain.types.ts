import type { WorkspaceRole } from "../features/tenants/types/tenant.types";

export type ProjectStatus =
  | "PLANNING"
  | "ACTIVE"
  | "ON_HOLD"
  | "COMPLETED"
  | "ARCHIVED";

export type PriorityLevel = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";

export type TaskStatus =
  | "TODO"
  | "IN_PROGRESS"
  | "IN_REVIEW"
  | "COMPLETED";

export interface Project {
  id: string;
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
  createdAt: string;
  updatedAt: string;
}

export interface Subtask {
  id: string;
  title: string;
  completed: boolean;
}

export interface Task {
  id: string;
  workspaceId: string;
  projectId: string;
  code: string;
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
  order: number;
  estimatedHours: number;
  createdAt: string;
  updatedAt: string;
}

export interface TeamMember {
  id: string;
  workspaceId: string;
  userId: string | null;
  name: string;
  email: string;
  avatarInitials: string;
  jobTitle: string;
  department: string;
  role: WorkspaceRole;
  status: "ACTIVE" | "INVITED" | "INACTIVE";
  capacityHoursPerWeek: number;
  joinedAt: string;
}

export interface TaskComment {
  id: string;
  workspaceId: string;
  taskId: string;
  authorId: string;
  authorName: string;
  authorInitials: string;
  content: string;
  createdAt: string;
}

export interface DiscussionReply {
  id: string;
  authorId: string;
  authorName: string;
  authorInitials: string;
  content: string;
  createdAt: string;
}

export interface ProjectDiscussion {
  id: string;
  workspaceId: string;
  projectId: string;
  authorId: string;
  authorName: string;
  authorInitials: string;
  title: string;
  content: string;
  pinned: boolean;
  replies: DiscussionReply[];
  createdAt: string;
}

export type ActivityEntityType =
  | "PROJECT"
  | "TASK"
  | "MEMBER"
  | "WORKSPACE"
  | "BILLING";

export interface ActivityLog {
  id: string;
  workspaceId: string;
  entityType: ActivityEntityType;
  entityId: string;
  entityTitle: string;
  action: string;
  actorId: string;
  actorName: string;
  details: string;
  createdAt: string;
}

export type NotificationType =
  | "INFO"
  | "SUCCESS"
  | "WARNING"
  | "TASK"
  | "MENTION";

export interface AppNotification {
  id: string;
  workspaceId: string;
  userId: string;
  title: string;
  message: string;
  type: NotificationType;
  read: boolean;
  link: string;
  createdAt: string;
}

export interface BillingInvoice {
  id: string;
  workspaceId: string;
  invoiceNumber: string;
  date: string;
  amount: number;
  status: "PAID" | "PENDING";
  planName: string;
  period: string;
}

export interface PaymentMethod {
  id: string;
  workspaceId: string;
  brand: "Visa" | "Mastercard" | "Amex";
  last4: string;
  expMonth: string;
  expYear: string;
  cardholderName: string;
  isDefault: boolean;
}

export interface UserPreferences {
  theme: "light" | "dark" | "system";
  compactSidebar: boolean;
  emailNotifications: boolean;
  taskAssignedAlerts: boolean;
  dueDateReminders: boolean;
  weeklyDigest: boolean;
  mentionAlerts: boolean;
}

