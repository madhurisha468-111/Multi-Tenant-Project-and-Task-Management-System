import { useMemo, useState } from "react";
import type { LegacyColumnDef } from "@tanstack/react-table/legacy";
import { Edit3, Eye, Search, Trash2, UserPlus, Users } from "lucide-react";
import { toast } from "sonner";
import PermissionGate from "../features/permissions/components/PermissionGate";
import { usePermissions } from "../features/permissions/hooks/usePermissions";
import { useWorkspaceData } from "../hooks/useWorkspaceData";
import { useAppDataStore } from "../stores/appDataStore";
import { Button } from "../components/ui/button";
import { Badge } from "../components/ui/badge";
import { RoleBadge } from "../components/common/StatusBadges";
import { DataTable } from "../components/common/DataTable";
import { EmptyState } from "../components/common/EmptyState";
import { ConfirmDialog } from "../components/common/ConfirmDialog";
import { MemberFormModal } from "../features/team/components/MemberFormModal";
import { MemberProfileModal } from "../features/team/components/MemberProfileModal";
import type { TeamMember } from "../types/domain.types";
import type { WorkspaceRole } from "../features/tenants/types/tenant.types";

interface TeamRow extends TeamMember {
  openTaskCount: number;
  completedTaskCount: number;
}

function Team() {
  const { members, tasks, currentMember, user } = useWorkspaceData();
  const { hasPermission } = usePermissions();
  const updateMember = useAppDataStore((s) => s.updateMember);
  const removeMember = useAppDataStore((s) => s.removeMember);

  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<"ALL" | WorkspaceRole>("ALL");
  const [statusFilter, setStatusFilter] = useState<
    "ALL" | TeamMember["status"]
  >("ALL");

  const [formOpen, setFormOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<TeamMember | null>(null);
  const [profileMember, setProfileMember] = useState<TeamMember | null>(null);
  const [removingMember, setRemovingMember] = useState<TeamMember | null>(null);

  const canManageRoles = hasPermission("member:manage_roles");

  const rows: TeamRow[] = useMemo(() => {
    const q = search.trim().toLowerCase();
    return members
      .filter((m) => {
        if (roleFilter !== "ALL" && m.role !== roleFilter) return false;
        if (statusFilter !== "ALL" && m.status !== statusFilter) return false;
        if (
          q &&
          !m.name.toLowerCase().includes(q) &&
          !m.email.toLowerCase().includes(q) &&
          !m.department.toLowerCase().includes(q) &&
          !m.jobTitle.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .map((m) => {
        const assigned = tasks.filter((t) => t.assigneeId === m.id);
        return {
          ...m,
          openTaskCount: assigned.filter((t) => t.status !== "COMPLETED")
            .length,
          completedTaskCount: assigned.filter((t) => t.status === "COMPLETED")
            .length,
        };
      });
  }, [members, tasks, search, roleFilter, statusFilter]);

  const columns: LegacyColumnDef<TeamRow, unknown>[] = useMemo(
    () => [
      {
        accessorKey: "name",
        header: "Member",
        cell: ({ row }) => (
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-100 text-xs font-bold text-blue-700 dark:bg-blue-950 dark:text-blue-300">
              {row.original.avatarInitials}
            </div>
            <div>
              <p className="font-semibold text-foreground">{row.original.name}</p>
              <p className="text-xs text-muted-foreground">
                {row.original.email}
              </p>
            </div>
          </div>
        ),
      },
      {
        accessorKey: "jobTitle",
        header: "Title & Dept",
        cell: ({ row }) => (
          <div>
            <p className="text-sm font-medium">{row.original.jobTitle}</p>
            <p className="text-xs text-muted-foreground">
              {row.original.department}
            </p>
          </div>
        ),
      },
      {
        accessorKey: "role",
        header: "Role",
        cell: ({ row }) =>
          canManageRoles && row.original.userId !== user?.id ? (
            <select
              aria-label={`Change role for ${row.original.name}`}
              value={row.original.role}
              onClick={(e) => e.stopPropagation()}
              onChange={(e) => {
                updateMember(
                  row.original.id,
                  { role: e.target.value as WorkspaceRole },
                  user?.name || "User",
                  currentMember?.id || user?.id || "system"
                );
                toast.success(
                  `Updated ${row.original.name} to ${e.target.value}.`
                );
              }}
              className="rounded-lg border border-input bg-background px-2 py-1 text-xs font-medium outline-none"
            >
              <option value="OWNER">OWNER</option>
              <option value="ADMIN">ADMIN</option>
              <option value="MEMBER">MEMBER</option>
            </select>
          ) : (
            <RoleBadge role={row.original.role} />
          ),
      },
      {
        accessorKey: "status",
        header: "Status",
        cell: ({ row }) => (
          <Badge
            variant={
              row.original.status === "ACTIVE"
                ? "success"
                : row.original.status === "INVITED"
                ? "warning"
                : "secondary"
            }
          >
            {row.original.status}
          </Badge>
        ),
      },
      {
        accessorKey: "openTaskCount",
        header: "Workload",
        cell: ({ row }) => (
          <span className="text-xs text-muted-foreground">
            <strong className="text-foreground">
              {row.original.openTaskCount}
            </strong>{" "}
            open • {row.original.completedTaskCount} done
          </span>
        ),
      },
      {
        id: "actions",
        header: "Actions",
        enableSorting: false,
        cell: ({ row }) => {
          const isSelf = row.original.userId === user?.id;
          return (
            <div
              className="flex items-center gap-1"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setProfileMember(row.original)}
                title="View member profile & tasks"
                className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <Eye size={15} />
              </button>
              <PermissionGate permission="member:edit">
                <button
                  type="button"
                  onClick={() => {
                    setEditingMember(row.original);
                    setFormOpen(true);
                  }}
                  title="Edit member"
                  className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-blue-600"
                >
                  <Edit3 size={15} />
                </button>
              </PermissionGate>
              <PermissionGate permission="member:remove">
                <button
                  type="button"
                  disabled={isSelf}
                  onClick={() => setRemovingMember(row.original)}
                  title={
                    isSelf
                      ? "You cannot remove yourself"
                      : "Remove member from workspace"
                  }
                  className="rounded-md p-1.5 text-muted-foreground hover:bg-rose-50 hover:text-rose-600 disabled:opacity-30"
                >
                  <Trash2 size={15} />
                </button>
              </PermissionGate>
            </div>
          );
        },
      },
    ],
    [canManageRoles, user, currentMember, updateMember]
  );

  const handleConfirmRemove = () => {
    if (!removingMember) return;
    removeMember(
      removingMember.id,
      user?.name || "User",
      currentMember?.id || user?.id || "system"
    );
    toast.success(`Removed ${removingMember.name} from workspace.`);
    setRemovingMember(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Team Members
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage workspace directory, invitations, role assignments, and member
            task load.
          </p>
        </div>

        <PermissionGate
          permission="member:invite"
          fallback={
            <span className="rounded-lg border border-border bg-muted/50 px-3 py-1.5 text-xs text-muted-foreground">
              Member role: Invite actions disabled
            </span>
          }
        >
          <Button
            onClick={() => {
              setEditingMember(null);
              setFormOpen(true);
            }}
          >
            <UserPlus size={16} />
            Invite Member
          </Button>
        </PermissionGate>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-card p-3.5">
        <div className="flex min-w-52 flex-1 items-center gap-2 rounded-lg border border-input bg-background px-3 py-1.5">
          <Search size={15} className="text-muted-foreground" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, email, title, or department..."
            className="w-full bg-transparent text-sm outline-none"
          />
        </div>

        <select
          aria-label="Filter by role"
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value as "ALL" | WorkspaceRole)}
          className="rounded-lg border border-input bg-background px-3 py-1.5 text-sm outline-none"
        >
          <option value="ALL">All Roles</option>
          <option value="OWNER">Owner</option>
          <option value="ADMIN">Admin</option>
          <option value="MEMBER">Member</option>
        </select>

        <select
          aria-label="Filter by member status"
          value={statusFilter}
          onChange={(e) =>
            setStatusFilter(e.target.value as "ALL" | TeamMember["status"])
          }
          className="rounded-lg border border-input bg-background px-3 py-1.5 text-sm outline-none"
        >
          <option value="ALL">All Statuses</option>
          <option value="ACTIVE">Active</option>
          <option value="INVITED">Invited</option>
          <option value="INACTIVE">Inactive</option>
        </select>
      </div>

      {rows.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No team members match your filter"
          description="Try clearing your search or invite a teammate to collaborate."
        />
      ) : (
        <DataTable
          data={rows}
          columns={columns}
          pageSize={8}
          onRowClick={(row) => setProfileMember(row)}
        />
      )}

      <MemberFormModal
        open={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditingMember(null);
        }}
        editingMember={editingMember}
      />

      <MemberProfileModal
        member={profileMember}
        onClose={() => setProfileMember(null)}
      />

      <ConfirmDialog
        open={Boolean(removingMember)}
        onClose={() => setRemovingMember(null)}
        onConfirm={handleConfirmRemove}
        title="Remove Team Member"
        description={`Remove ${removingMember?.name} from this workspace? Their open tasks will be unassigned.`}
        confirmLabel="Remove Member"
      />
    </div>
  );
}

export default Team;
