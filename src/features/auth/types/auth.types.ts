import type { WorkspaceRole } from "../../tenants/types/tenant.types";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  avatarInitials: string;
  jobTitle: string;
  phone?: string;
  timezone: string;
  twoFactorEnabled: boolean;
  createdAt: string;
}

export interface RegisteredAccount extends AuthUser {
  passwordHash: string;
  workspaceRoles: Record<string, WorkspaceRole>;
}

export interface LoginCredentials {
  email: string;
  password: string;
  rememberMe?: boolean;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
  jobTitle?: string;
}

export interface AuthSession {
  id: string;
  device: string;
  location: string;
  lastActive: string;
  current: boolean;
}

