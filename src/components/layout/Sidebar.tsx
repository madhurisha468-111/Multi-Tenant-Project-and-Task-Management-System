import { NavLink, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  FolderKanban,
  CheckSquare,
  Users,
  Settings,
  Sparkles,
  ChartNoAxesCombined,
  Bell,
  Layers,
  CreditCard,
  LogOut,
  X,
  Lock,
} from "lucide-react";
import { toast } from "sonner";
import { useWorkspaceStore } from "../../stores/workspaceStore";
import { useAuthStore } from "../../stores/authStore";
import { useWorkspaceData } from "../../hooks/useWorkspaceData";
import { usePermissions } from "../../features/permissions/hooks/usePermissions";
import { authApi } from "../../features/auth/services/authApi";
import { RoleBadge } from "../common/StatusBadges";

interface SidebarProps {
  mobileOpen: boolean;
  onClose: () => void;
}

const Sidebar = ({ mobileOpen, onClose }: SidebarProps) => {
  const navigate = useNavigate();
  const activeWorkspace = useWorkspaceStore((state) => state.activeWorkspace);
  const user = useAuthStore((state) => state.user);
  const { unreadNotificationsCount } = useWorkspaceData();
  const { hasPermission } = usePermissions();

  const workspaceNav = [
    { name: "Dashboard", path: "/", icon: LayoutDashboard, end: true },
    { name: "Projects", path: "/projects", icon: FolderKanban, end: false },
    { name: "Tasks & Kanban", path: "/tasks", icon: CheckSquare, end: false },
    { name: "Team", path: "/team", icon: Users, end: false },
  ];

  const insightsNav = [
    {
      name: "Reports & Analytics",
      path: "/reports",
      icon: ChartNoAxesCombined,
      restricted: !hasPermission("report:view"),
    },
    {
      name: "AI Assistant",
      path: "/ai",
      icon: Sparkles,
      restricted: !hasPermission("ai:use"),
    },
  ];

  const adminNav = [
    {
      name: "Notifications",
      path: "/notifications",
      icon: Bell,
      badge: unreadNotificationsCount,
      restricted: false,
    },
    {
      name: "Billing & Plans",
      path: "/billing",
      icon: CreditCard,
      badge: 0,
      restricted: !hasPermission("billing:view"),
    },
    {
      name: "Settings",
      path: "/settings",
      icon: Settings,
      badge: 0,
      restricted: false,
    },
  ];

  const handleLogout = () => {
    authApi.logout();
    toast.info("Signed out successfully.");
    onClose();
    navigate("/login", { replace: true });
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center justify-between gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${
      isActive
        ? "bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300"
        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
    }`;

  const content = (
    <div className="flex h-full flex-col bg-card text-card-foreground">
      <div className="flex h-16 items-center justify-between border-b border-border px-5">
        <NavLink
          to="/"
          onClick={onClose}
          className="flex items-center gap-2.5"
        >
          <div className="rounded-lg bg-blue-600 p-2 text-white">
            <Layers size={18} />
          </div>
          <span className="text-lg font-bold tracking-tight">WorkSpace</span>
        </NavLink>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close navigation menu"
          className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted md:hidden"
        >
          <X size={18} />
        </button>
      </div>

      <div className="border-b border-border p-4">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
          Active Tenant
        </p>
        <button
          type="button"
          onClick={() => {
            onClose();
            navigate("/workspaces");
          }}
          className="mt-2 w-full rounded-xl border border-border bg-muted/30 p-3 text-left transition hover:border-blue-400 hover:bg-muted/60"
        >
          <p className="truncate text-sm font-semibold text-foreground">
            {activeWorkspace?.name || "Select Workspace"}
          </p>
          <div className="mt-1.5 flex items-center justify-between">
            {activeWorkspace ? (
              <RoleBadge role={activeWorkspace.role} />
            ) : (
              <span className="text-xs text-muted-foreground">No role</span>
            )}
            <span className="text-[11px] font-medium text-blue-600">
              Switch
            </span>
          </div>
        </button>
      </div>

      <nav className="flex-1 space-y-6 overflow-y-auto p-4">
        <div>
          <p className="mb-2 px-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            Workspace
          </p>
          <div className="space-y-1">
            {workspaceNav.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  end={item.end}
                  onClick={onClose}
                  className={navLinkClass}
                >
                  <span className="flex items-center gap-3">
                    <Icon size={18} />
                    {item.name}
                  </span>
                </NavLink>
              );
            })}
          </div>
        </div>

        <div>
          <p className="mb-2 px-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            Insights
          </p>
          <div className="space-y-1">
            {insightsNav.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  onClick={onClose}
                  className={navLinkClass}
                >
                  <span className="flex items-center gap-3">
                    <Icon size={18} />
                    {item.name}
                  </span>
                  {item.restricted && (
                    <Lock size={13} className="text-muted-foreground" />
                  )}
                </NavLink>
              );
            })}
          </div>
        </div>

        <div>
          <p className="mb-2 px-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            Administration
          </p>
          <div className="space-y-1">
            {adminNav.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  onClick={onClose}
                  className={navLinkClass}
                >
                  <span className="flex items-center gap-3">
                    <Icon size={18} />
                    {item.name}
                  </span>
                  {item.badge > 0 && (
                    <span className="rounded-full bg-rose-500 px-1.5 py-0.5 text-[11px] font-semibold text-white">
                      {item.badge}
                    </span>
                  )}
                  {item.restricted && (
                    <Lock size={13} className="text-muted-foreground" />
                  )}
                </NavLink>
              );
            })}
          </div>
        </div>
      </nav>

      <div className="border-t border-border p-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-100 text-xs font-bold text-blue-700 dark:bg-blue-950 dark:text-blue-300">
              {user?.avatarInitials ?? "US"}
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-foreground">
                {user?.name ?? "User"}
              </p>
              <p className="truncate text-xs text-muted-foreground">
                {user?.email ?? ""}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            title="Sign out"
            aria-label="Sign out"
            className="rounded-lg p-2 text-muted-foreground transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
          >
            <LogOut size={17} />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="fixed left-0 top-0 z-40 hidden h-screen w-64 border-r border-border md:block">
        {content}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
            onClick={onClose}
          />
          <aside className="relative z-10 h-full w-72 border-r border-border shadow-xl">
            {content}
          </aside>
        </div>
      )}
    </>
  );
};

export default Sidebar;
