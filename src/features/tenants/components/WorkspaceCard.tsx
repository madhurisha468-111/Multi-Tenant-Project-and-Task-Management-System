import { Building2, CheckCircle2 } from "lucide-react";
import type { Workspace } from "../types/tenant.types";
import { RoleBadge } from "../../../components/common/StatusBadges";

interface Props {
  workspace: Workspace;
  active: boolean;
  onSelect: () => void;
}

function WorkspaceCard({ workspace, active, onSelect }: Props) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={`flex h-full w-full flex-col justify-between rounded-xl border p-5 text-left transition hover:border-blue-400 hover:shadow-sm ${
        active
          ? "border-blue-500 bg-blue-50/70 dark:bg-blue-950/30"
          : "border-border bg-card"
      }`}
    >
      <div>
        <div className="flex items-center justify-between">
          <div className="rounded-lg bg-muted p-2.5 text-foreground">
            <Building2 size={20} />
          </div>

          {active && <CheckCircle2 size={20} className="text-blue-600" />}
        </div>

        <h3 className="mt-4 font-semibold text-foreground">{workspace.name}</h3>

        <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
          {workspace.description || "No description provided."}
        </p>
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-border pt-3 text-xs text-muted-foreground">
        <RoleBadge role={workspace.role} />
        <span className="font-medium uppercase">{workspace.plan} Plan</span>
      </div>
    </button>
  );
}

export default WorkspaceCard;
