import api from "../../../services/api";
import { useAuthStore } from "../../../stores/authStore";
import { useWorkspaceStore } from "../../../stores/workspaceStore";
import type { LoginCredentials, RegisterPayload } from "../types/auth.types";

const USE_REMOTE = import.meta.env.VITE_USE_REMOTE_API === "true";

export const authApi = {
  async login(credentials: LoginCredentials) {
    if (USE_REMOTE) {
      const { data } = await api.post("/v1/auth/login", credentials);
      return data;
    }

    const result = useAuthStore.getState().login(credentials);
    if (result.ok && result.user) {
      useWorkspaceStore.getState().syncWorkspacesForUser(result.user.id);
    }
    return result;
  },

  async register(payload: RegisterPayload) {
    if (USE_REMOTE) {
      const { data } = await api.post("/v1/auth/register", payload);
      return data;
    }

    const result = useAuthStore.getState().register(payload);
    if (result.ok && result.user) {
      useWorkspaceStore.getState().syncWorkspacesForUser(result.user.id);
    }
    return result;
  },

  async requestPasswordReset(email: string) {
    if (USE_REMOTE) {
      const { data } = await api.post("/v1/auth/forgot-password", { email });
      return data;
    }
    return useAuthStore.getState().requestPasswordReset(email);
  },

  async resetPassword(token: string, newPassword: string) {
    if (USE_REMOTE) {
      const { data } = await api.post("/v1/auth/reset-password", {
        token,
        newPassword,
      });
      return data;
    }
    return useAuthStore.getState().resetPassword(token, newPassword);
  },

  logout() {
    useAuthStore.getState().logout();
    useWorkspaceStore.getState().syncWorkspacesForUser(null);
  },
};

