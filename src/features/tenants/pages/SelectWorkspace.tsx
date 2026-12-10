import { useNavigate } from "react-router-dom";
import { Plus, Layers, LogOut, ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import WorkspaceCard from "../components/WorkspaceCard";
import { useWorkspaceStore } from "../../../stores/workspaceStore";
import { useAuthStore } from "../../../stores/authStore";
import { authApi } from "../../auth/services/authApi";

function SelectWorkspace() {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const workspaces = useWorkspaceStore((s) => s.workspaces);
  const activeWorkspace = useWorkspaceStore((s) => s.activeWorkspace);
  const setActiveWorkspace = useWorkspaceStore((s) => s.setActiveWorkspace);

  const handleSelect = (id: string) => {
    setActiveWorkspace(id);
    const chosen = workspaces.find((w) => w.id === id);
    toast.success(`Switched to ${chosen?.name ?? "workspace"}`);
    navigate("/");
  };

  const handleLogout = () => {
    authApi.logout();
    toast.info("Signed out.");
    navigate("/login", { replace: true });
  };

  return (
    <div className="min-h-screen bg-slate-50 p-6 md:p-12 dark:bg-slate-950">
      <div className="mx-auto max-w-5xl">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-blue-600 p-2.5 text-white">
              <Layers size={22} />
            </div>
            <div>
              <h1 className="text-xl font-bold text-foreground">WorkSpace</h1>
              <p className="text-xs text-muted-foreground">
                Signed in as {user?.name} ({user?.email})
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {activeWorkspace && (
              <button
                type="button"
                onClick={() => navigate("/")}
                className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-2 text-sm font-medium text-foreground hover:bg-muted"
              >
                <ArrowLeft size={16} />
                Back to Dashboard
              </button>
            )}
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-2 text-sm font-medium text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30"
            >
              <LogOut size={16} />
              Sign Out
            </button>
          </div>
        </div>

        <div className="mt-10">
          <h2 className="text-3xl font-bold text-foreground">
            Your workspaces
          </h2>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Only organizations where {user?.email} is a member are displayed.
          </p>
        </div>

        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {workspaces.map((workspace) => (
            <WorkspaceCard
              key={workspace.id}
              workspace={workspace}
              active={activeWorkspace?.id === workspace.id}
              onSelect={() => handleSelect(workspace.id)}
            />
          ))}

          <button
            type="button"
            onClick={() => navigate("/onboarding/workspace")}
            className="flex min-h-48 flex-col items-center justify-center rounded-xl border-2 border-dashed border-border bg-card p-5 text-muted-foreground transition hover:border-blue-500 hover:text-blue-600"
          >
            <Plus size={28} />
            <span className="mt-3 text-sm font-semibold">
              Create New Workspace
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}

export default SelectWorkspace;
