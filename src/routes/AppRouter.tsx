import type { ReactNode } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import CreateWorkspace from "../features/tenants/pages/CreateWorkspace";
import SelectWorkspace from "../features/tenants/pages/SelectWorkspace";
import AppLayout from "../layouts/AppLayout";
import { useAuthStore } from "../stores/authStore";
import { useWorkspaceStore } from "../stores/workspaceStore";

import Dashboard from "../pages/Dashboard";
import Projects from "../pages/Projects";
import ProjectDetail from "../pages/ProjectDetail";
import Tasks from "../pages/Tasks";
import Team from "../pages/Team";
import Reports from "../pages/Reports";
import AiAssistant from "../pages/AiAssistant";
import Notifications from "../pages/Notifications";
import Billing from "../pages/Billing";
import Settings from "../pages/Settings";

import AuthLayout from "../features/auth/components/AuthLayout";
import Login from "../features/auth/pages/Login";
import Register from "../features/auth/pages/Register";
import ForgotPassword from "../features/auth/pages/ForgotPassword";
import ResetPassword from "../features/auth/pages/ResetPassword";

function RequireAuth({
  children,
  requireWorkspace = true,
}: {
  children: ReactNode;
  requireWorkspace?: boolean;
}) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const workspaces = useWorkspaceStore((s) => s.workspaces);
  const activeWorkspace = useWorkspaceStore((s) => s.activeWorkspace);

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (requireWorkspace && workspaces.length === 0) {
    return <Navigate to="/onboarding/workspace" replace />;
  }

  if (requireWorkspace && !activeWorkspace && workspaces.length > 0) {
    return <Navigate to="/workspaces" replace />;
  }

  return <>{children}</>;
}

function AppRouter() {
  return (
    <Routes>
      {/* Auth Routes */}
      <Route element={<AuthLayout />}>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
      </Route>

      {/* Onboarding & Workspace Selection Routes (Authenticated) */}
      <Route
        path="/onboarding/workspace"
        element={
          <RequireAuth requireWorkspace={false}>
            <CreateWorkspace />
          </RequireAuth>
        }
      />

      <Route
        path="/workspaces"
        element={
          <RequireAuth requireWorkspace={false}>
            <SelectWorkspace />
          </RequireAuth>
        }
      />

      {/* Main App Routes */}
      <Route
        element={
          <RequireAuth>
            <AppLayout />
          </RequireAuth>
        }
      >
        <Route path="/" element={<Dashboard />} />
        <Route path="/projects" element={<Projects />} />
        <Route path="/projects/:projectId" element={<ProjectDetail />} />
        <Route path="/tasks" element={<Tasks />} />
        <Route path="/team" element={<Team />} />
        <Route path="/reports" element={<Reports />} />
        <Route path="/ai" element={<AiAssistant />} />
        <Route path="/notifications" element={<Notifications />} />
        <Route path="/billing" element={<Billing />} />
        <Route path="/settings" element={<Settings />} />
      </Route>

      {/* Fallback Route */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default AppRouter;
