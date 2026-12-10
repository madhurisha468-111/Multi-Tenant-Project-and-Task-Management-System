import { create } from "zustand";
import { persist } from "zustand/middleware";
import { SEED_USERS } from "../data/mockSeedData";
import type {
  AuthSession,
  AuthUser,
  LoginCredentials,
  RegisterPayload,
  RegisteredAccount,
} from "../features/auth/types/auth.types";
import type { UserPreferences } from "../types/domain.types";

interface AuthState {
  user: AuthUser | null;
  token: string | null;
  isAuthenticated: boolean;
  rememberMe: boolean;
  rememberedEmail: string;
  accounts: RegisteredAccount[];
  preferences: UserPreferences;
  sessions: AuthSession[];
  resetTokens: Record<string, { email: string; expiresAt: number }>;

  login: (credentials: LoginCredentials) => { ok: boolean; error?: string; user?: AuthUser };
  register: (payload: RegisterPayload) => { ok: boolean; error?: string; user?: AuthUser };
  logout: () => void;
  requestPasswordReset: (email: string) => { ok: boolean; token?: string; error?: string };
  resetPassword: (token: string, newPassword: string) => { ok: boolean; error?: string };
  updateProfile: (updates: Partial<Pick<AuthUser, "name" | "jobTitle" | "phone" | "timezone">>) => void;
  changePassword: (currentPassword: string, newPassword: string) => { ok: boolean; error?: string };
  toggleTwoFactor: (enabled: boolean) => void;
  revokeSession: (sessionId: string) => void;
  updatePreferences: (updates: Partial<UserPreferences>) => void;
}

const defaultPreferences: UserPreferences = {
  theme: "light",
  compactSidebar: false,
  emailNotifications: true,
  taskAssignedAlerts: true,
  dueDateReminders: true,
  weeklyDigest: false,
  mentionAlerts: true,
};

const defaultSessions: AuthSession[] = [
  {
    id: "sess-1",
    device: "Chrome on Windows 11",
    location: "San Francisco, US",
    lastActive: "Active now",
    current: true,
  },
  {
    id: "sess-2",
    device: "Safari on macOS Sonoma",
    location: "San Jose, US",
    lastActive: "2 hours ago",
    current: false,
  },
];

function computeInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "US";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function toAuthUser(acc: RegisteredAccount): AuthUser {
  return {
    id: acc.id,
    name: acc.name,
    email: acc.email,
    avatarInitials: acc.avatarInitials,
    jobTitle: acc.jobTitle,
    phone: acc.phone,
    timezone: acc.timezone,
    twoFactorEnabled: acc.twoFactorEnabled,
    createdAt: acc.createdAt,
  };
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      isAuthenticated: false,
      rememberMe: true,
      rememberedEmail: "alex@acme.io",
      accounts: SEED_USERS,
      preferences: defaultPreferences,
      sessions: defaultSessions,
      resetTokens: {},

      login: ({ email, password, rememberMe = true }) => {
        const normalized = email.trim().toLowerCase();
        const account = get().accounts.find(
          (acc) => acc.email.toLowerCase() === normalized
        );

        if (!account || account.passwordHash !== password) {
          return {
            ok: false,
            error: "Invalid email or password. Try alex@acme.io / Password123!",
          };
        }

        const user = toAuthUser(account);
        const token = `mock-jwt-${account.id}-${Date.now()}`;

        set({
          user,
          token,
          isAuthenticated: true,
          rememberMe,
          rememberedEmail: rememberMe ? account.email : "",
        });

        return { ok: true, user };
      },

      register: ({ name, email, password, jobTitle = "Workspace Owner" }) => {
        const normalized = email.trim().toLowerCase();
        const exists = get().accounts.some(
          (acc) => acc.email.toLowerCase() === normalized
        );

        if (exists) {
          return {
            ok: false,
            error: "An account with this email already exists.",
          };
        }

        const newAccount: RegisteredAccount = {
          id: `user-${crypto.randomUUID().slice(0, 8)}`,
          name: name.trim(),
          email: normalized,
          passwordHash: password,
          avatarInitials: computeInitials(name),
          jobTitle,
          phone: "",
          timezone: "UTC",
          twoFactorEnabled: false,
          createdAt: new Date().toISOString(),
          workspaceRoles: {},
        };

        const user = toAuthUser(newAccount);
        const token = `mock-jwt-${newAccount.id}-${Date.now()}`;

        set((state) => ({
          accounts: [...state.accounts, newAccount],
          user,
          token,
          isAuthenticated: true,
          rememberMe: true,
          rememberedEmail: newAccount.email,
        }));

        return { ok: true, user };
      },

      logout: () => {
        set({
          user: null,
          token: null,
          isAuthenticated: false,
        });
      },

      requestPasswordReset: (email) => {
        const normalized = email.trim().toLowerCase();
        const exists = get().accounts.some(
          (acc) => acc.email.toLowerCase() === normalized
        );

        if (!exists) {
          return {
            ok: false,
            error: "No account found with that email address.",
          };
        }

        const token = `rst-${crypto.randomUUID().slice(0, 8)}`;
        set((state) => ({
          resetTokens: {
            ...state.resetTokens,
            [token]: {
              email: normalized,
              expiresAt: Date.now() + 30 * 60 * 1000,
            },
          },
        }));

        return { ok: true, token };
      },

      resetPassword: (token, newPassword) => {
        const entry = get().resetTokens[token];
        if (!entry || entry.expiresAt < Date.now()) {
          return {
            ok: false,
            error: "This reset link is invalid or has expired.",
          };
        }

        set((state) => {
          const nextTokens = { ...state.resetTokens };
          delete nextTokens[token];
          return {
            accounts: state.accounts.map((acc) =>
              acc.email.toLowerCase() === entry.email
                ? { ...acc, passwordHash: newPassword }
                : acc
            ),
            resetTokens: nextTokens,
          };
        });

        return { ok: true };
      },

      updateProfile: (updates) => {
        const currentUser = get().user;
        if (!currentUser) return;

        const nextName = updates.name?.trim() || currentUser.name;
        const nextUser: AuthUser = {
          ...currentUser,
          ...updates,
          name: nextName,
          avatarInitials: computeInitials(nextName),
        };

        set((state) => ({
          user: nextUser,
          accounts: state.accounts.map((acc) =>
            acc.id === currentUser.id
              ? {
                  ...acc,
                  ...updates,
                  name: nextName,
                  avatarInitials: nextUser.avatarInitials,
                }
              : acc
          ),
        }));
      },

      changePassword: (currentPassword, newPassword) => {
        const currentUser = get().user;
        if (!currentUser) {
          return { ok: false, error: "Not authenticated." };
        }

        const account = get().accounts.find((acc) => acc.id === currentUser.id);
        if (!account || account.passwordHash !== currentPassword) {
          return { ok: false, error: "Current password is incorrect." };
        }

        set((state) => ({
          accounts: state.accounts.map((acc) =>
            acc.id === currentUser.id
              ? { ...acc, passwordHash: newPassword }
              : acc
          ),
        }));

        return { ok: true };
      },

      toggleTwoFactor: (enabled) => {
        const currentUser = get().user;
        if (!currentUser) return;

        set((state) => ({
          user: { ...currentUser, twoFactorEnabled: enabled },
          accounts: state.accounts.map((acc) =>
            acc.id === currentUser.id
              ? { ...acc, twoFactorEnabled: enabled }
              : acc
          ),
        }));
      },

      revokeSession: (sessionId) => {
        set((state) => ({
          sessions: state.sessions.filter(
            (s) => s.id !== sessionId || s.current
          ),
        }));
      },

      updatePreferences: (updates) => {
        set((state) => ({
          preferences: { ...state.preferences, ...updates },
        }));
      },
    }),
    {
      name: "auth-storage-v1",
    }
  )
);

