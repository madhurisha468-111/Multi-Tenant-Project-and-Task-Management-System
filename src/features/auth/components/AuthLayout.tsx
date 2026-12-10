import { CheckCircle2, Layers } from "lucide-react";
import { Navigate, Outlet } from "react-router-dom";
import { useAuthStore } from "../../../stores/authStore";
import { useWorkspaceStore } from "../../../stores/workspaceStore";

function AuthLayout() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const workspaces = useWorkspaceStore((s) => s.workspaces);

  if (isAuthenticated) {
    return (
      <Navigate
        to={workspaces.length > 0 ? "/" : "/onboarding/workspace"}
        replace
      />
    );
  }

  return (
    <div className="flex min-h-screen bg-slate-50 dark:bg-slate-950">
      <div className="hidden w-1/2 flex-col justify-between bg-slate-900 p-12 text-white lg:flex">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-blue-600 p-2 text-white">
            <Layers size={24} />
          </div>
          <span className="text-2xl font-bold tracking-tight">WorkSpace</span>
        </div>

        <div className="space-y-6">
          <h1 className="text-4xl font-bold leading-tight tracking-tight">
            Manage your projects.
            <br />
            Empower every tenant.
          </h1>
          <p className="max-w-md text-slate-300">
            Organize multi-tenant workspaces, track sprint tasks on Kanban, enforce
            role-based access, and inspect real-time project velocity.
          </p>
          <ul className="space-y-3 text-sm text-slate-300">
            <li className="flex items-center gap-2.5">
              <CheckCircle2 size={17} className="text-blue-400" />
              Isolated tenant workspaces with Owner, Admin & Member roles
            </li>
            <li className="flex items-center gap-2.5">
              <CheckCircle2 size={17} className="text-blue-400" />
              Interactive Kanban board, task checklists & collaboration feeds
            </li>
            <li className="flex items-center gap-2.5">
              <CheckCircle2 size={17} className="text-blue-400" />
              Analytics reports, CSV exports, and AI planning assistant
            </li>
          </ul>
        </div>

        <p className="text-sm text-slate-400">
          © 2026 WorkSpace SaaS. Prepared for Spring Boot & PostgreSQL backend.
        </p>
      </div>

      <div className="flex flex-1 flex-col items-center justify-center p-6">
        <div className="mb-8 flex items-center gap-2.5 lg:hidden">
          <div className="rounded-lg bg-blue-600 p-2 text-white">
            <Layers size={20} />
          </div>
          <span className="text-xl font-bold text-slate-900 dark:text-white">
            WorkSpace
          </span>
        </div>

        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <Outlet />
        </div>
      </div>
    </div>
  );
}

export default AuthLayout;
