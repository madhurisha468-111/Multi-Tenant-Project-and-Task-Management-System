import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  rememberMe: z.boolean().optional(),
});

export const registerSchema = z
  .object({
    name: z.string().min(2, "Full name must be at least 2 characters"),
    email: z.string().email("Please enter a valid email address"),
    jobTitle: z.string().min(2, "Job title is required"),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .regex(/[A-Z]/, "Include at least one uppercase letter")
      .regex(/[0-9]/, "Include at least one number"),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const forgotPasswordSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
});

export const resetPasswordSchema = z
  .object({
    token: z.string().min(4, "Reset token is required"),
    newPassword: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .regex(/[A-Z]/, "Include at least one uppercase letter")
      .regex(/[0-9]/, "Include at least one number"),
    confirmPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const workspaceSchema = z.object({
  name: z.string().min(2, "Workspace name must be at least 2 characters").max(60),
  description: z.string().max(300, "Description must be under 300 characters"),
  industry: z.string().min(2, "Industry is required"),
  timezone: z.string().min(2, "Timezone is required"),
  billingEmail: z.string().email("Enter a valid billing email").optional().or(z.literal("")),
});

export const projectSchema = z
  .object({
    key: z
      .string()
      .min(2, "Key must be 2–6 characters")
      .max(6, "Key must be 2–6 characters")
      .regex(/^[A-Za-z0-9]+$/, "Alphanumeric characters only"),
    name: z.string().min(3, "Project name must be at least 3 characters").max(80),
    description: z.string().min(5, "Provide a brief project description"),
    status: z.enum(["PLANNING", "ACTIVE", "ON_HOLD", "COMPLETED", "ARCHIVED"]),
    priority: z.enum(["LOW", "MEDIUM", "HIGH", "CRITICAL"]),
    startDate: z.string().min(1, "Start date is required"),
    deadline: z.string().min(1, "Deadline is required"),
    managerId: z.string().min(1, "Project manager is required"),
    tagsText: z.string().optional(),
  })
  .refine((data) => data.deadline >= data.startDate, {
    message: "Deadline must be on or after start date",
    path: ["deadline"],
  });

export const taskSchema = z
  .object({
    projectId: z.string().min(1, "Select a project"),
    title: z.string().min(3, "Task title must be at least 3 characters").max(120),
    description: z.string().min(3, "Task description is required"),
    status: z.enum(["TODO", "IN_PROGRESS", "IN_REVIEW", "COMPLETED"]),
    priority: z.enum(["LOW", "MEDIUM", "HIGH", "CRITICAL"]),
    assigneeId: z.string().nullable().optional(),
    startDate: z.string().min(1, "Start date is required"),
    dueDate: z.string().min(1, "Due date is required"),
    estimatedHours: z.coerce.number().min(0.5, "Minimum 0.5h").max(500),
    labelsText: z.string().optional(),
  })
  .refine((data) => data.dueDate >= data.startDate, {
    message: "Due date must be on or after start date",
    path: ["dueDate"],
  });

export const inviteMemberSchema = z.object({
  name: z.string().min(2, "Full name is required"),
  email: z.string().email("Valid email address is required"),
  jobTitle: z.string().min(2, "Job title is required"),
  department: z.string().min(2, "Department is required"),
  role: z.enum(["OWNER", "ADMIN", "MEMBER"]),
  capacityHoursPerWeek: z.coerce.number().min(5).max(80),
});

export const paymentMethodSchema = z.object({
  brand: z.enum(["Visa", "Mastercard", "Amex"]),
  cardholderName: z.string().min(2, "Cardholder name is required"),
  cardNumber: z
    .string()
    .regex(/^\d{16}$/, "Enter a 16-digit simulated card number (digits only)"),
  expMonth: z.string().regex(/^(0[1-9]|1[0-2])$/, "MM (01-12)"),
  expYear: z.string().regex(/^20\d{2}$/, "YYYY (e.g. 2029)"),
});

