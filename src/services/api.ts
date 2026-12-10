import axios from "axios";

/**
 * Axios client pre-configured for the future Spring Boot REST backend.
 * Currently, frontend services delegate to Zustand + localStorage mock stores
 * unless VITE_USE_REMOTE_API=true is enabled.
 */
const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "http://localhost:8080/api",
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 15000,
});

api.interceptors.request.use((config) => {
  try {
    const authRaw = localStorage.getItem("auth-storage-v1");
    if (authRaw) {
      const parsed = JSON.parse(authRaw) as { state?: { token?: string } };
      if (parsed.state?.token) {
        config.headers.Authorization = `Bearer ${parsed.state.token}`;
      }
    }

    const wsRaw = localStorage.getItem("workspace-storage-v2");
    if (wsRaw) {
      const parsed = JSON.parse(wsRaw) as {
        state?: { activeWorkspace?: { id?: string } };
      };
      if (parsed.state?.activeWorkspace?.id) {
        config.headers["X-Workspace-Id"] = parsed.state.activeWorkspace.id;
      }
    }
  } catch {
    // Ignore storage parse failures in interceptor
  }
  return config;
});

export default api;
