import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import type { z } from "zod";
import { ModalDialog } from "../../../components/ui/dialog";
import { Button } from "../../../components/ui/button";
import { inviteMemberSchema } from "../../../lib/validationSchemas";
import { useAppDataStore } from "../../../stores/appDataStore";
import { useWorkspaceData } from "../../../hooks/useWorkspaceData";
import { usePermissions } from "../../permissions/hooks/usePermissions";
import type { TeamMember } from "../../../types/domain.types";

type MemberFormValues = z.infer<typeof inviteMemberSchema>;

interface MemberFormModalProps {
  open: boolean;
  onClose: () => void;
  editingMember?: TeamMember | null;
}

export function MemberFormModal({
  open,
  onClose,
  editingMember,
}: MemberFormModalProps) {
  const { workspaceId, currentMember, user } = useWorkspaceData();
  const { hasPermission } = usePermissions();
  const canManageRoles = hasPermission("member:manage_roles");

  const inviteMember = useAppDataStore((s) => s.inviteMember);
  const updateMember = useAppDataStore((s) => s.updateMember);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<MemberFormValues>({
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    resolver: zodResolver(inviteMemberSchema) as any,
  });

  useEffect(() => {
    if (!open) return;
    if (editingMember) {
      reset({
        name: editingMember.name,
        email: editingMember.email,
        jobTitle: editingMember.jobTitle,
        department: editingMember.department,
        role: editingMember.role,
        capacityHoursPerWeek: editingMember.capacityHoursPerWeek,
      });
    } else {
      reset({
        name: "",
        email: "",
        jobTitle: "",
        department: "Engineering",
        role: "MEMBER",
        capacityHoursPerWeek: 40,
      });
    }
  }, [open, editingMember, reset]);

  const onSubmit = (values: MemberFormValues) => {
    const actorName = user?.name || "User";
    const actorId = currentMember?.id || user?.id || "system";

    if (editingMember) {
      updateMember(
        editingMember.id,
        {
          name: values.name,
          email: values.email,
          jobTitle: values.jobTitle,
          department: values.department,
          role: canManageRoles ? values.role : editingMember.role,
          capacityHoursPerWeek: Number(values.capacityHoursPerWeek),
        },
        actorName,
        actorId
      );
      toast.success(`Updated member profile for ${values.name}.`);
    } else {
      inviteMember(
        {
          workspaceId,
          name: values.name,
          email: values.email,
          jobTitle: values.jobTitle,
          department: values.department,
          role: canManageRoles ? values.role : "MEMBER",
          capacityHoursPerWeek: Number(values.capacityHoursPerWeek),
        },
        actorName,
        actorId
      );
      toast.success(`Invitation sent to ${values.email}.`);
    }

    onClose();
  };

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title={editingMember ? `Edit ${editingMember.name}` : "Invite Team Member"}
      description={
        editingMember
          ? "Update job details, weekly capacity, and workspace role."
          : "Send a workspace invitation and configure initial access permissions."
      }
      size="md"
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Full Name
            </label>
            <input
              placeholder="Samira Khan"
              className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:border-blue-500"
              {...register("name")}
            />
            {errors.name && (
              <p className="mt-1 text-xs text-rose-600">{errors.name.message}</p>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Work Email
            </label>
            <input
              type="email"
              placeholder="samira@company.io"
              className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:border-blue-500"
              {...register("email")}
            />
            {errors.email && (
              <p className="mt-1 text-xs text-rose-600">
                {errors.email.message}
              </p>
            )}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Job Title
            </label>
            <input
              placeholder="Senior Product Engineer"
              className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:border-blue-500"
              {...register("jobTitle")}
            />
            {errors.jobTitle && (
              <p className="mt-1 text-xs text-rose-600">
                {errors.jobTitle.message}
              </p>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Department
            </label>
            <input
              placeholder="Engineering"
              className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:border-blue-500"
              {...register("department")}
            />
            {errors.department && (
              <p className="mt-1 text-xs text-rose-600">
                {errors.department.message}
              </p>
            )}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Workspace Role {!canManageRoles && "(Owner Only)"}
            </label>
            <select
              disabled={!canManageRoles}
              className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:border-blue-500 disabled:opacity-60"
              {...register("role")}
            >
              <option value="MEMBER">Member</option>
              <option value="ADMIN">Admin</option>
              <option value="OWNER">Owner</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Capacity (hrs/week)
            </label>
            <input
              type="number"
              className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:border-blue-500"
              {...register("capacityHoursPerWeek")}
            />
            {errors.capacityHoursPerWeek && (
              <p className="mt-1 text-xs text-rose-600">
                {errors.capacityHoursPerWeek.message}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-border pt-4">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit">
            {editingMember ? "Save Member" : "Send Invite"}
          </Button>
        </div>
      </form>
    </ModalDialog>
  );
}

