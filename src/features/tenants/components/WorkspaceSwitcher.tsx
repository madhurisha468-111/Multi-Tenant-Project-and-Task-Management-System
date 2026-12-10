import { useNavigate } from "react-router-dom";
import { Building2, Plus, Grid2x2 } from "lucide-react";
import { toast } from "sonner";
import { useWorkspaceStore } from "../../../stores/workspaceStore";

function WorkspaceSwitcher() {
  const navigate = useNavigate();
  const workspaces = useWorkspaceStore((state) => state.workspaces);
  const activeWorkspace = useWorkspaceStore((state) => state.activeWorkspace);
  const setActiveWorkspace = useWorkspaceStore(
    (state) => state.setActiveWorkspace
  );

  const handleChange = (id: string) => {
    setActiveWorkspace(id);
    const target = workspaces.find((w) => w.id === id);
    if (target) {
      toast.success(`Switched workspace to ${target.name} (${target.role})`);
    }
  };

  return (
    <div className="flex items-center gap-2">
      <div className="flex items-center gap-2 rounded-lg border border-border bg-background px-2.5 py-1.5">
        <Building2 size={16} className="shrink-0 text-blue-600" />
        <select
          aria-label="Switch active workspace"
          value={activeWorkspace?.id ?? ""}
          onChange={(e) => handleChange(e.target.value)}
          className="max-w-36 cursor-pointer bg-transparent text-sm font-medium text-foreground outline-none sm:max-w-52"
        >
          {workspaces.map((workspace) => (
            <option
              key={workspace.id}
              value={workspace.id}
              className="bg-card text-foreground"
            >
              {workspace.name} ({workspace.role})
            </option>
          ))}
        </select>
      </div>

      <button
        type="button"
        onClick={() => navigate("/workspaces")}
        title="All workspaces"
        aria-label="Manage workspaces"
        className="rounded-lg border border-border p-2 text-muted-foreground transition hover:bg-muted hover:text-foreground"
      >
        <Grid2x2 size={16} />
      </button>

      <button
        type="button"
        onClick={() => navigate("/onboarding/workspace")}
        title="Create new workspace"
        aria-label="Create new workspace"
        className="hidden rounded-lg border border-border p-2 text-muted-foreground transition hover:bg-muted hover:text-foreground sm:inline-flex"
      >
        <Plus size={16} />
      </button>
    </div>
  );
}

export default WorkspaceSwitcher;
