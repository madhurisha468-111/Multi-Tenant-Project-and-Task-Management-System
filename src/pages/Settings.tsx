import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Bell,
  Building2,
  Check,
  KeyRound,
  Lock,
  Monitor,
  Moon,
  Palette,
  Shield,
  ShieldCheck,
  Sun,
  Trash2,
  User,
} from "lucide-react";
import { toast } from "sonner";
import type { z } from "zod";
import { useAuthStore } from "../stores/authStore";
import { useWorkspaceStore } from "../stores/workspaceStore";
import { usePermissions } from "../features/permissions/hooks/usePermissions";
import {
  PERMISSION_DESCRIPTIONS,
  rolePermissions,
} from "../features/permissions/config/rolePermissions";
import type { Permission } from "../features/permissions/types/permission.types";
import { tenantApi } from "../features/tenants/services/tenantApi";
import { authApi } from "../features/auth/services/authApi";
import { workspaceSchema } from "../lib/validationSchemas";
import { Button } from "../components/ui/button";
import { Badge } from "../components/ui/badge";
import { RoleBadge } from "../components/common/StatusBadges";
import { ConfirmDialog } from "../components/common/ConfirmDialog";
import { AccessDeniedState } from "../components/common/EmptyState";

type SettingsTab =
  | "profile"
  | "account"
  | "workspace"
  | "notifications"
  | "appearance"
  | "security"
  | "roles";

type WorkspaceFormValues = z.infer<typeof workspaceSchema>;

function Settings() {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const preferences = useAuthStore((s) => s.preferences);
  const sessions = useAuthStore((s) => s.sessions);
  const updateProfile = useAuthStore((s) => s.updateProfile);
  const updatePreferences = useAuthStore((s) => s.updatePreferences);
  const changePassword = useAuthStore((s) => s.changePassword);
  const toggleTwoFactor = useAuthStore((s) => s.toggleTwoFactor);
  const revokeSession = useAuthStore((s) => s.revokeSession);

  const workspaces = useWorkspaceStore((s) => s.workspaces);
  const activeWorkspace = useWorkspaceStore((s) => s.activeWorkspace);
  const { hasPermission } = usePermissions();

  const [activeTab, setActiveTab] = useState<SettingsTab>("profile");
  const [deleteWsOpen, setDeleteWsOpen] = useState(false);

  // Profile local state
  const [name, setName] = useState(user?.name ?? "");
  const [jobTitle, setJobTitle] = useState(user?.jobTitle ?? "");
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [timezone, setTimezone] = useState(user?.timezone ?? "UTC");

  // Password change state
  const [currentPw, setCurrentPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [confirmPw, setConfirmPw] = useState("");

  const {
    register: registerWs,
    handleSubmit: handleWsSubmit,
    reset: resetWs,
    formState: { errors: wsErrors },
  } = useForm<WorkspaceFormValues>({
    resolver: zodResolver(workspaceSchema),
  });

  useEffect(() => {
    if (activeWorkspace) {
      resetWs({
        name: activeWorkspace.name,
        description: activeWorkspace.description,
        industry: activeWorkspace.industry,
        timezone: activeWorkspace.timezone,
        billingEmail: activeWorkspace.billingEmail,
      });
    }
  }, [activeWorkspace, resetWs]);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("Name cannot be empty.");
      return;
    }
    updateProfile({ name, jobTitle, phone, timezone });
    toast.success("Profile updated.");
  };

  const handleSaveWorkspace = async (values: WorkspaceFormValues) => {
    if (!activeWorkspace) return;
    await tenantApi.updateWorkspace(activeWorkspace.id, {
      name: values.name,
      description: values.description,
      industry: values.industry,
      timezone: values.timezone,
      billingEmail: values.billingEmail,
    });
    toast.success(`Updated workspace "${values.name}".`);
  };

  const handlePasswordUpdate = (e: React.FormEvent) => {
    e.preventDefault();
    if (newPw.length < 8) {
      toast.error("New password must be at least 8 characters.");
      return;
    }
    if (newPw !== confirmPw) {
      toast.error("New passwords do not match.");
      return;
    }
    const res = changePassword(currentPw, newPw);
    if (!res.ok) {
      toast.error(res.error || "Could not update password.");
      return;
    }
    setCurrentPw("");
    setNewPw("");
    setConfirmPw("");
    toast.success("Password updated successfully.");
  };

  const tabs: { id: SettingsTab; label: string; icon: typeof User }[] = [
    { id: "profile", label: "User Profile", icon: User },
    { id: "account", label: "Account", icon: KeyRound },
    { id: "workspace", label: "Workspace", icon: Building2 },
    { id: "notifications", label: "Notifications", icon: Bell },
    { id: "appearance", label: "Appearance", icon: Palette },
    { id: "security", label: "Security", icon: Lock },
    { id: "roles", label: "Roles & Permissions", icon: Shield },
  ];

  const allPermissions = Object.keys(PERMISSION_DESCRIPTIONS) as Permission[];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          Settings
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Manage your personal profile, workspace configuration, appearance,
          security, and RBAC matrix.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-4">
        {/* Settings Navigation */}
        <aside className="space-y-1 rounded-xl border border-border bg-card p-2.5 lg:h-fit">
          {tabs.map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium transition ${
                  active
                    ? "bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                <Icon size={16} />
                {t.label}
              </button>
            );
          })}
        </aside>

        {/* Settings Panel */}
        <div className="rounded-xl border border-border bg-card p-6 lg:col-span-3">
          {activeTab === "profile" && (
            <form onSubmit={handleSaveProfile} className="space-y-5">
              <div>
                <h2 className="text-lg font-semibold">User Profile</h2>
                <p className="text-xs text-muted-foreground">
                  Update your personal display name and contact preferences.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-muted-foreground">
                    Full Name
                  </label>
                  <input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-muted-foreground">
                    Job Title
                  </label>
                  <input
                    value={jobTitle}
                    onChange={(e) => setJobTitle(e.target.value)}
                    className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-muted-foreground">
                    Phone Number
                  </label>
                  <input
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-muted-foreground">
                    Timezone
                  </label>
                  <select
                    value={timezone}
                    onChange={(e) => setTimezone(e.target.value)}
                    className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none"
                  >
                    <option value="America/Los_Angeles">
                      America/Los_Angeles (PT)
                    </option>
                    <option value="America/New_York">
                      America/New_York (ET)
                    </option>
                    <option value="Europe/London">Europe/London (GMT)</option>
                    <option value="Asia/Kolkata">Asia/Kolkata (IST)</option>
                    <option value="UTC">UTC</option>
                  </select>
                </div>
              </div>

              <Button type="submit">Save Profile</Button>
            </form>
          )}

          {activeTab === "account" && (
            <div className="space-y-5">
              <div>
                <h2 className="text-lg font-semibold">Account Settings</h2>
                <p className="text-xs text-muted-foreground">
                  Review your identity details and tenant memberships.
                </p>
              </div>

              <div className="grid gap-4 rounded-xl border border-border bg-muted/20 p-4 sm:grid-cols-2">
                <div>
                  <p className="text-xs text-muted-foreground">Account Email</p>
                  <p className="mt-1 font-medium">{user?.email}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">User ID</p>
                  <p className="mt-1 font-mono text-xs">{user?.id}</p>
                </div>
              </div>

              <div>
                <h3 className="mb-2 text-sm font-semibold">
                  Your Workspaces ({workspaces.length})
                </h3>
                <div className="divide-y divide-border rounded-xl border border-border">
                  {workspaces.map((ws) => (
                    <div
                      key={ws.id}
                      className="flex items-center justify-between px-4 py-3 text-sm"
                    >
                      <span className="font-medium">{ws.name}</span>
                      <RoleBadge role={ws.role} />
                    </div>
                  ))}
                </div>
              </div>

              <div className="border-t border-border pt-4">
                <Button
                  type="button"
                  variant="destructive"
                  onClick={() => {
                    authApi.logout();
                    navigate("/login", { replace: true });
                  }}
                >
                  Sign Out of Account
                </Button>
              </div>
            </div>
          )}

          {activeTab === "workspace" && (
            <div className="space-y-6">
              {!hasPermission("settings:manage") ? (
                <AccessDeniedState
                  title="Workspace Settings Restricted"
                  message="Only Workspace Owners and Admins can modify workspace-wide settings."
                  requiredRole="ADMIN or OWNER"
                />
              ) : (
                <>
                  <form
                    onSubmit={handleWsSubmit(handleSaveWorkspace)}
                    className="space-y-4"
                  >
                    <div>
                      <h2 className="text-lg font-semibold">
                        Workspace Settings
                      </h2>
                      <p className="text-xs text-muted-foreground">
                        Configure tenant identity and defaults for{" "}
                        {activeWorkspace?.name}.
                      </p>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-xs font-semibold uppercase text-muted-foreground">
                          Workspace Name
                        </label>
                        <input
                          className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none"
                          {...registerWs("name")}
                        />
                        {wsErrors.name && (
                          <p className="mt-1 text-xs text-rose-600">
                            {wsErrors.name.message}
                          </p>
                        )}
                      </div>

                      <div>
                        <label className="mb-1 block text-xs font-semibold uppercase text-muted-foreground">
                          Industry
                        </label>
                        <input
                          className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none"
                          {...registerWs("industry")}
                        />
                      </div>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-xs font-semibold uppercase text-muted-foreground">
                          Timezone
                        </label>
                        <select
                          className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none"
                          {...registerWs("timezone")}
                        >
                          <option value="America/Los_Angeles">
                            America/Los_Angeles
                          </option>
                          <option value="America/New_York">
                            America/New_York
                          </option>
                          <option value="Europe/London">Europe/London</option>
                          <option value="Asia/Kolkata">Asia/Kolkata</option>
                          <option value="UTC">UTC</option>
                        </select>
                      </div>

                      <div>
                        <label className="mb-1 block text-xs font-semibold uppercase text-muted-foreground">
                          Billing Email
                        </label>
                        <input
                          type="email"
                          className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none"
                          {...registerWs("billingEmail")}
                        />
                      </div>
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-semibold uppercase text-muted-foreground">
                        Description
                      </label>
                      <textarea
                        rows={3}
                        className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none"
                        {...registerWs("description")}
                      />
                    </div>

                    <Button type="submit">Save Workspace Settings</Button>
                  </form>

                  {hasPermission("workspace:manage") && (
                    <div className="rounded-xl border border-rose-200 bg-rose-50/50 p-4 dark:border-rose-900 dark:bg-rose-950/20">
                      <h3 className="text-sm font-semibold text-rose-700 dark:text-rose-300">
                        Danger Zone
                      </h3>
                      <p className="mt-1 text-xs text-muted-foreground">
                        Deleting this workspace permanently removes it from your
                        tenant directory.
                      </p>
                      <Button
                        type="button"
                        variant="destructive"
                        size="sm"
                        className="mt-3"
                        onClick={() => setDeleteWsOpen(true)}
                      >
                        <Trash2 size={14} /> Delete Workspace
                      </Button>
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {activeTab === "notifications" && (
            <div className="space-y-5">
              <div>
                <h2 className="text-lg font-semibold">
                  Notification Preferences
                </h2>
                <p className="text-xs text-muted-foreground">
                  Choose which alerts appear in your feed and weekly digests.
                </p>
              </div>

              <div className="divide-y divide-border rounded-xl border border-border">
                {(
                  [
                    {
                      key: "emailNotifications",
                      label: "Email Notifications",
                      desc: "Receive critical updates via email.",
                    },
                    {
                      key: "taskAssignedAlerts",
                      label: "Task Assignment Alerts",
                      desc: "Notify when a task is assigned or reassigned to you.",
                    },
                    {
                      key: "dueDateReminders",
                      label: "Due Date Reminders",
                      desc: "Alert 24 hours before task deadlines.",
                    },
                    {
                      key: "mentionAlerts",
                      label: "Comment & Discussion Mentions",
                      desc: "Notify when teammates mention you in threads.",
                    },
                    {
                      key: "weeklyDigest",
                      label: "Weekly Workspace Digest",
                      desc: "Summary of completed projects and velocity every Monday.",
                    },
                  ] as const
                ).map((item) => (
                  <label
                    key={item.key}
                    className="flex cursor-pointer items-center justify-between gap-4 p-4"
                  >
                    <div>
                      <p className="text-sm font-medium">{item.label}</p>
                      <p className="text-xs text-muted-foreground">
                        {item.desc}
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      checked={preferences[item.key]}
                      onChange={(e) => {
                        updatePreferences({ [item.key]: e.target.checked });
                        toast.success("Notification preference saved.");
                      }}
                      className="h-4 w-4 rounded border-slate-300 text-blue-600"
                    />
                  </label>
                ))}
              </div>
            </div>
          )}

          {activeTab === "appearance" && (
            <div className="space-y-5">
              <div>
                <h2 className="text-lg font-semibold">Appearance Settings</h2>
                <p className="text-xs text-muted-foreground">
                  Customize theme mode across your workspace dashboard.
                </p>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                {(
                  [
                    { id: "light", label: "Light", icon: Sun },
                    { id: "dark", label: "Dark", icon: Moon },
                    { id: "system", label: "System", icon: Monitor },
                  ] as const
                ).map((opt) => {
                  const Icon = opt.icon;
                  const active = preferences.theme === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        updatePreferences({ theme: opt.id });
                        toast.success(`Theme set to ${opt.label}.`);
                      }}
                      className={`flex items-center gap-3 rounded-xl border p-4 text-left transition ${
                        active
                          ? "border-blue-500 bg-blue-50/50 dark:bg-blue-950/30"
                          : "border-border hover:border-blue-300"
                      }`}
                    >
                      <Icon size={18} />
                      <span className="font-medium">{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === "security" && (
            <div className="space-y-6">
              <div>
                <h2 className="text-lg font-semibold">Security Settings</h2>
                <p className="text-xs text-muted-foreground">
                  Manage password credentials, two-factor protection, and active
                  sessions.
                </p>
              </div>

              <form
                onSubmit={handlePasswordUpdate}
                className="space-y-3 rounded-xl border border-border p-4"
              >
                <h3 className="text-sm font-semibold">Change Password</h3>
                <div className="grid gap-3 sm:grid-cols-3">
                  <input
                    type="password"
                    value={currentPw}
                    onChange={(e) => setCurrentPw(e.target.value)}
                    placeholder="Current password"
                    className="rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none"
                  />
                  <input
                    type="password"
                    value={newPw}
                    onChange={(e) => setNewPw(e.target.value)}
                    placeholder="New password (min 8)"
                    className="rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none"
                  />
                  <input
                    type="password"
                    value={confirmPw}
                    onChange={(e) => setConfirmPw(e.target.value)}
                    placeholder="Confirm new password"
                    className="rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none"
                  />
                </div>
                <Button type="submit" size="sm">
                  Update Password
                </Button>
              </form>

              <div className="flex items-center justify-between rounded-xl border border-border p-4">
                <div className="flex items-center gap-3">
                  <ShieldCheck size={20} className="text-emerald-600" />
                  <div>
                    <p className="text-sm font-semibold">
                      Two-Factor Authentication (2FA)
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Simulated authenticator app verification on sign-in.
                    </p>
                  </div>
                </div>
                <Button
                  type="button"
                  variant={user?.twoFactorEnabled ? "outline" : "default"}
                  size="sm"
                  onClick={() => {
                    const next = !user?.twoFactorEnabled;
                    toggleTwoFactor(next);
                    toast.success(next ? "2FA enabled." : "2FA disabled.");
                  }}
                >
                  {user?.twoFactorEnabled ? "Disable 2FA" : "Enable 2FA"}
                </Button>
              </div>

              <div>
                <h3 className="mb-2 text-sm font-semibold">Active Sessions</h3>
                <div className="divide-y divide-border rounded-xl border border-border">
                  {sessions.map((s) => (
                    <div
                      key={s.id}
                      className="flex flex-wrap items-center justify-between gap-3 p-3.5 text-sm"
                    >
                      <div>
                        <p className="font-medium">
                          {s.device}{" "}
                          {s.current && (
                            <Badge variant="success" className="ml-1.5">
                              Current
                            </Badge>
                          )}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {s.location} • {s.lastActive}
                        </p>
                      </div>
                      {!s.current && (
                        <Button
                          type="button"
                          variant="outline"
                          size="xs"
                          onClick={() => {
                            revokeSession(s.id);
                            toast.success("Session revoked.");
                          }}
                        >
                          Revoke
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === "roles" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold">
                    Role & Permission Matrix
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Your active role in{" "}
                    <strong>{activeWorkspace?.name}</strong> is{" "}
                    <strong>{activeWorkspace?.role}</strong>.
                  </p>
                </div>
                {activeWorkspace && <RoleBadge role={activeWorkspace.role} />}
              </div>

              <div className="overflow-x-auto rounded-xl border border-border">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead className="border-b border-border bg-muted/40 text-xs uppercase text-muted-foreground">
                    <tr>
                      <th className="px-4 py-3">Permission</th>
                      <th className="px-4 py-3 text-center">Owner</th>
                      <th className="px-4 py-3 text-center">Admin</th>
                      <th className="px-4 py-3 text-center">Member</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {allPermissions.map((perm) => (
                      <tr key={perm}>
                        <td className="px-4 py-2.5">
                          <p className="font-mono text-xs font-semibold">
                            {perm}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {PERMISSION_DESCRIPTIONS[perm]}
                          </p>
                        </td>
                        {(["OWNER", "ADMIN", "MEMBER"] as const).map((role) => (
                          <td key={role} className="px-4 py-2.5 text-center">
                            {rolePermissions[role].includes(perm) ? (
                              <Check
                                size={16}
                                className="mx-auto text-emerald-600"
                              />
                            ) : (
                              <span className="text-muted-foreground">—</span>
                            )}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={deleteWsOpen}
        onClose={() => setDeleteWsOpen(false)}
        onConfirm={async () => {
          if (!activeWorkspace) return;
          const deletedName = activeWorkspace.name;
          await tenantApi.deleteWorkspace(activeWorkspace.id);
          toast.success(`Deleted workspace "${deletedName}".`);
          const remaining = useWorkspaceStore.getState().workspaces;
          navigate(remaining.length > 0 ? "/workspaces" : "/onboarding/workspace", {
            replace: true,
          });
        }}
        title="Delete Workspace"
        description={`Are you sure you want to delete "${activeWorkspace?.name}"? You will be redirected to another workspace or onboarding.`}
        confirmLabel="Delete Workspace"
      />
    </div>
  );
}

export default Settings;
