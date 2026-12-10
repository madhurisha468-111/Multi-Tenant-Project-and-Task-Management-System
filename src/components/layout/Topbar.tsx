import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Bell,
  CheckCheck,
  CreditCard,
  FolderKanban,
  LogOut,
  Menu,
  Search,
  Settings,
  CheckSquare,
  Users,
  Grid2x2,
} from "lucide-react";
import { toast } from "sonner";
import WorkspaceSwitcher from "../../features/tenants/components/WorkspaceSwitcher";
import { useAuthStore } from "../../stores/authStore";
import { useAppDataStore } from "../../stores/appDataStore";
import { useWorkspaceData } from "../../hooks/useWorkspaceData";
import { authApi } from "../../features/auth/services/authApi";
import { formatRelativeTime } from "../../lib/formatters";
import { RoleBadge } from "../common/StatusBadges";

interface TopbarProps {
  onOpenMobileMenu: () => void;
}

function Topbar({ onOpenMobileMenu }: TopbarProps) {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const {
    activeWorkspace,
    workspaceId,
    projects,
    tasks,
    members,
    notifications,
    unreadNotificationsCount,
  } = useWorkspaceData();
  const markNotificationRead = useAppDataStore((s) => s.markNotificationRead);
  const markAllNotificationsRead = useAppDataStore(
    (s) => s.markAllNotificationsRead
  );

  const [searchQuery, setSearchQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const searchRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (searchRef.current && !searchRef.current.contains(target)) {
        setSearchOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(target)) {
        setNotifOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(target)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return { projects: [], tasks: [], members: [] };
    return {
      projects: projects
        .filter(
          (p) =>
            p.name.toLowerCase().includes(q) ||
            p.key.toLowerCase().includes(q)
        )
        .slice(0, 4),
      tasks: tasks
        .filter(
          (t) =>
            t.title.toLowerCase().includes(q) ||
            t.code.toLowerCase().includes(q)
        )
        .slice(0, 4),
      members: members
        .filter(
          (m) =>
            m.name.toLowerCase().includes(q) ||
            m.email.toLowerCase().includes(q)
        )
        .slice(0, 3),
    };
  }, [searchQuery, projects, tasks, members]);

  const hasResults =
    searchResults.projects.length > 0 ||
    searchResults.tasks.length > 0 ||
    searchResults.members.length > 0;

  const handleLogout = () => {
    setProfileOpen(false);
    authApi.logout();
    toast.info("Signed out.");
    navigate("/login", { replace: true });
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-border bg-card/95 px-4 backdrop-blur-sm sm:px-6">
      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="rounded-lg border border-border p-2 text-foreground hover:bg-muted md:hidden"
        >
          <Menu size={18} />
        </button>

        <WorkspaceSwitcher />
      </div>

      <div className="flex items-center gap-3">
        {/* Global Search */}
        <div ref={searchRef} className="relative hidden sm:block">
          <div className="flex items-center gap-2 rounded-lg border border-border bg-background px-3 py-1.5 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-500/20">
            <Search size={16} className="text-muted-foreground" />
            <input
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setSearchOpen(true);
              }}
              onFocus={() => setSearchOpen(true)}
              placeholder="Search projects, tasks, team..."
              aria-label="Global workspace search"
              className="w-48 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground lg:w-64"
            />
          </div>

          {searchOpen && searchQuery.trim() && (
            <div className="absolute right-0 mt-2 w-80 overflow-hidden rounded-xl border border-border bg-card shadow-xl">
              {!hasResults ? (
                <p className="p-4 text-center text-xs text-muted-foreground">
                  No matches in {activeWorkspace?.name ?? "this workspace"}.
                </p>
              ) : (
                <div className="max-h-80 divide-y divide-border overflow-y-auto">
                  {searchResults.projects.length > 0 && (
                    <div className="p-2">
                      <p className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                        Projects
                      </p>
                      {searchResults.projects.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => {
                            setSearchOpen(false);
                            setSearchQuery("");
                            navigate(`/projects/${p.id}`);
                          }}
                          className="flex w-full items-center gap-2.5 rounded-lg px-2 py-2 text-left text-sm hover:bg-muted"
                        >
                          <FolderKanban size={15} className="text-blue-600" />
                          <span className="truncate font-medium">{p.name}</span>
                          <span className="ml-auto text-xs text-muted-foreground">
                            {p.key}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}

                  {searchResults.tasks.length > 0 && (
                    <div className="p-2">
                      <p className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                        Tasks
                      </p>
                      {searchResults.tasks.map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => {
                            setSearchOpen(false);
                            setSearchQuery("");
                            navigate(`/tasks?taskId=${t.id}`);
                          }}
                          className="flex w-full items-center gap-2.5 rounded-lg px-2 py-2 text-left text-sm hover:bg-muted"
                        >
                          <CheckSquare size={15} className="text-emerald-600" />
                          <span className="truncate font-medium">{t.title}</span>
                          <span className="ml-auto text-xs text-muted-foreground">
                            {t.code}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}

                  {searchResults.members.length > 0 && (
                    <div className="p-2">
                      <p className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                        Team
                      </p>
                      {searchResults.members.map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => {
                            setSearchOpen(false);
                            setSearchQuery("");
                            navigate("/team");
                          }}
                          className="flex w-full items-center gap-2.5 rounded-lg px-2 py-2 text-left text-sm hover:bg-muted"
                        >
                          <Users size={15} className="text-violet-600" />
                          <span className="truncate font-medium">{m.name}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Notifications Popover */}
        <div ref={notifRef} className="relative">
          <button
            type="button"
            onClick={() => {
              setNotifOpen((prev) => !prev);
              setProfileOpen(false);
            }}
            aria-label="Open notifications"
            className="relative rounded-lg border border-border p-2 text-muted-foreground transition hover:bg-muted hover:text-foreground"
          >
            <Bell size={18} />
            {unreadNotificationsCount > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
                {unreadNotificationsCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-2 w-80 overflow-hidden rounded-xl border border-border bg-card shadow-xl sm:w-96">
              <div className="flex items-center justify-between border-b border-border px-4 py-3">
                <div>
                  <h3 className="text-sm font-semibold">Notifications</h3>
                  <p className="text-xs text-muted-foreground">
                    {unreadNotificationsCount} unread in {activeWorkspace?.name}
                  </p>
                </div>
                {unreadNotificationsCount > 0 && user && (
                  <button
                    type="button"
                    onClick={() => {
                      markAllNotificationsRead(workspaceId, user.id);
                      toast.success("All notifications marked as read.");
                    }}
                    className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:underline"
                  >
                    <CheckCheck size={14} />
                    Mark all read
                  </button>
                )}
              </div>

              <div className="max-h-80 divide-y divide-border overflow-y-auto">
                {notifications.length === 0 ? (
                  <p className="p-6 text-center text-sm text-muted-foreground">
                    You&apos;re all caught up!
                  </p>
                ) : (
                  notifications.slice(0, 5).map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => {
                        markNotificationRead(n.id);
                        setNotifOpen(false);
                        navigate(n.link || "/notifications");
                      }}
                      className={`flex w-full items-start gap-3 px-4 py-3 text-left transition hover:bg-muted/60 ${
                        !n.read ? "bg-blue-50/50 dark:bg-blue-950/20" : ""
                      }`}
                    >
                      <span
                        className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                          n.read ? "bg-transparent" : "bg-blue-600"
                        }`}
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-foreground">
                          {n.title}
                        </p>
                        <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">
                          {n.message}
                        </p>
                        <p className="mt-1 text-[11px] text-muted-foreground">
                          {formatRelativeTime(n.createdAt)}
                        </p>
                      </div>
                    </button>
                  ))
                )}
              </div>

              <div className="border-t border-border bg-muted/30 p-2 text-center">
                <button
                  type="button"
                  onClick={() => {
                    setNotifOpen(false);
                    navigate("/notifications");
                  }}
                  className="w-full rounded-lg py-1.5 text-xs font-semibold text-blue-600 hover:bg-muted"
                >
                  View all notifications
                </button>
              </div>
            </div>
          )}
        </div>

        {/* User Profile Dropdown */}
        <div ref={profileRef} className="relative">
          <button
            type="button"
            onClick={() => {
              setProfileOpen((prev) => !prev);
              setNotifOpen(false);
            }}
            aria-label="Open user account menu"
            className="flex items-center gap-2 rounded-full border border-border bg-background p-1 pr-2.5 transition hover:bg-muted"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-600 text-xs font-bold text-white">
              {user?.avatarInitials ?? "US"}
            </div>
            <span className="hidden max-w-28 truncate text-sm font-medium md:inline">
              {user?.name ?? "User"}
            </span>
          </button>

          {profileOpen && (
            <div className="absolute right-0 mt-2 w-64 overflow-hidden rounded-xl border border-border bg-card shadow-xl">
              <div className="border-b border-border p-4">
                <p className="truncate text-sm font-semibold">{user?.name}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {user?.email}
                </p>
                {activeWorkspace && (
                  <div className="mt-2 flex items-center gap-2">
                    <RoleBadge role={activeWorkspace.role} />
                    <span className="truncate text-xs text-muted-foreground">
                      {activeWorkspace.name}
                    </span>
                  </div>
                )}
              </div>

              <div className="p-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen(false);
                    navigate("/workspaces");
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-foreground hover:bg-muted"
                >
                  <Grid2x2 size={15} />
                  Switch Workspace
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen(false);
                    navigate("/billing");
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-foreground hover:bg-muted"
                >
                  <CreditCard size={15} />
                  Billing & Subscription
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen(false);
                    navigate("/settings");
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-foreground hover:bg-muted"
                >
                  <Settings size={15} />
                  Settings
                </button>
              </div>

              <div className="border-t border-border p-1.5">
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                >
                  <LogOut size={15} />
                  Sign Out
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

export default Topbar;
