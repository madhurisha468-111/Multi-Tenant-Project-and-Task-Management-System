import api from "../../../services/api";
import { useAppDataStore } from "../../../stores/appDataStore";
import { useAuthStore } from "../../../stores/authStore";
import { useWorkspaceStore } from "../../../stores/workspaceStore";
import type {
  CreateWorkspaceRequest,
  UpdateWorkspaceRequest,
} from "../types/tenant.types";

const USE_REMOTE = import.meta.env.VITE_USE_REMOTE_API === "true";

export const tenantApi = {
  async createWorkspace(payload: CreateWorkspaceRequest) {
    if (USE_REMOTE) {
      const { data } = await api.post("/v1/workspaces", payload);
      return data;
    }

    const user = useAuthStore.getState().user;
    const workspace = useWorkspaceStore.getState().addWorkspace({
      ...payload,
      ownerId: user?.id,
    });

    if (user) {
      useAppDataStore.getState().ensureWorkspaceOwnerMember(workspace.id, {
        userId: user.id,
        name: user.name,
        email: user.email,
        avatarInitials: user.avatarInitials,
        jobTitle: user.jobTitle,
      });
    }

    return workspace;
  },

  async updateWorkspace(id: string, payload: UpdateWorkspaceRequest) {
    if (USE_REMOTE) {
      const { data } = await api.put(`/v1/workspaces/${id}`, payload);
      return data;
    }
    useWorkspaceStore.getState().updateWorkspace(id, payload);
  },

  async deleteWorkspace(id: string) {
    if (USE_REMOTE) {
      await api.delete(`/v1/workspaces/${id}`);
      return;
    }
    useWorkspaceStore.getState().deleteWorkspace(id);
  },
};

