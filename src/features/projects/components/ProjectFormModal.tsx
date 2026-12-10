import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import type { z } from "zod";
import { ModalDialog } from "../../../components/ui/dialog";
import { Button } from "../../../components/ui/button";
import { projectSchema } from "../../../lib/validationSchemas";
import { useAppDataStore } from "../../../stores/appDataStore";
import { useWorkspaceData } from "../../../hooks/useWorkspaceData";
import { getRelativeIsoDate } from "../../../lib/formatters";
import type { Project } from "../../../types/domain.types";

type ProjectFormValues = z.infer<typeof projectSchema>;

interface ProjectFormModalProps {
  open: boolean;
  onClose: () => void;
  editingProject?: Project | null;
}

function ProjectFormContent({
  onClose,
  editingProject,
}: {
  onClose: () => void;
  editingProject?: Project | null;
}) {
  const { workspaceId, members, currentMember, user } = useWorkspaceData();
  const createProject = useAppDataStore((s) => s.createProject);
  const updateProject = useAppDataStore((s) => s.updateProject);

  const defaultManager = currentMember?.id || members[0]?.id || "";
  const [selectedMembers, setSelectedMembers] = useState<string[]>(() =>
    editingProject
      ? editingProject.memberIds
      : defaultManager
      ? [defaultManager]
      : []
  );

  const [defaultDates] = useState(() => ({
    today: getRelativeIsoDate(0),
    nextMonth: getRelativeIsoDate(30),
  }));

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ProjectFormValues>({
    resolver: zodResolver(projectSchema),
    defaultValues: editingProject
      ? {
          key: editingProject.key,
          name: editingProject.name,
          description: editingProject.description,
          status: editingProject.status,
          priority: editingProject.priority,
          startDate: editingProject.startDate,
          deadline: editingProject.deadline,
          managerId: editingProject.managerId,
          tagsText: editingProject.tags.join(", "),
        }
      : {
          key: "",
          name: "",
          description: "",
          status: "ACTIVE",
          priority: "MEDIUM",
          startDate: defaultDates.today,
          deadline: defaultDates.nextMonth,
          managerId: defaultManager,
          tagsText: "",
        },
  });

  const toggleMember = (id: string) => {
    setSelectedMembers((prev) =>
      prev.includes(id) ? prev.filter((m) => m !== id) : [...prev, id]
    );
  };

  const onSubmit = (values: ProjectFormValues) => {
    const tags = (values.tagsText || "")
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

    const memberIds = Array.from(
      new Set([...selectedMembers, values.managerId].filter(Boolean))
    );

    const actorName = user?.name || "User";
    const actorId = currentMember?.id || user?.id || "system";

    if (editingProject) {
      updateProject(
        editingProject.id,
        {
          key: values.key.toUpperCase(),
          name: values.name,
          description: values.description,
          status: values.status,
          priority: values.priority,
          startDate: values.startDate,
          deadline: values.deadline,
          managerId: values.managerId,
          memberIds,
          tags,
        },
        actorName,
        actorId
      );
      toast.success(`Project "${values.name}" updated.`);
    } else {
      createProject(
        {
          workspaceId,
          key: values.key.toUpperCase(),
          name: values.name,
          description: values.description,
          status: values.status,
          priority: values.priority,
          startDate: values.startDate,
          deadline: values.deadline,
          managerId: values.managerId,
          memberIds,
          tags,
        },
        actorName,
        actorId
      );
      toast.success(`Project "${values.name}" created.`);
    }

    onClose();
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Project Key
          </label>
          <input
            placeholder="ACME"
            className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm uppercase outline-none focus:border-blue-500"
            {...register("key")}
          />
          {errors.key && (
            <p className="mt-1 text-xs text-rose-600">{errors.key.message}</p>
          )}
        </div>

        <div className="sm:col-span-2">
          <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Project Name
          </label>
          <input
            placeholder="Customer Portal Modernization"
            className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:border-blue-500"
            {...register("name")}
          />
          {errors.name && (
            <p className="mt-1 text-xs text-rose-600">{errors.name.message}</p>
          )}
        </div>
      </div>

      <div>
        <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          Description
        </label>
        <textarea
          rows={3}
          placeholder="Scope, goals, and key deliverables..."
          className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:border-blue-500"
          {...register("description")}
        />
        {errors.description && (
          <p className="mt-1 text-xs text-rose-600">
            {errors.description.message}
          </p>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Status
          </label>
          <select
            className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:border-blue-500"
            {...register("status")}
          >
            <option value="PLANNING">Planning</option>
            <option value="ACTIVE">Active</option>
            <option value="ON_HOLD">On Hold</option>
            <option value="COMPLETED">Completed</option>
            <option value="ARCHIVED">Archived</option>
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Priority
          </label>
          <select
            className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:border-blue-500"
            {...register("priority")}
          >
            <option value="LOW">Low</option>
            <option value="MEDIUM">Medium</option>
            <option value="HIGH">High</option>
            <option value="CRITICAL">Critical</option>
          </select>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Start Date
          </label>
          <input
            type="date"
            className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:border-blue-500"
            {...register("startDate")}
          />
          {errors.startDate && (
            <p className="mt-1 text-xs text-rose-600">
              {errors.startDate.message}
            </p>
          )}
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Deadline
          </label>
          <input
            type="date"
            className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:border-blue-500"
            {...register("deadline")}
          />
          {errors.deadline && (
            <p className="mt-1 text-xs text-rose-600">
              {errors.deadline.message}
            </p>
          )}
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Project Manager
          </label>
          <select
            className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:border-blue-500"
            {...register("managerId")}
          >
            {members.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
          {errors.managerId && (
            <p className="mt-1 text-xs text-rose-600">
              {errors.managerId.message}
            </p>
          )}
        </div>
      </div>

      <div>
        <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          Tags (comma-separated)
        </label>
        <input
          placeholder="Backend, Billing, Q4-OKR"
          className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:border-blue-500"
          {...register("tagsText")}
        />
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          Project Team Members
        </label>
        <div className="grid max-h-36 gap-2 overflow-y-auto rounded-lg border border-border p-3 sm:grid-cols-2">
          {members.map((member) => (
            <label
              key={member.id}
              className="flex cursor-pointer items-center gap-2 rounded-md p-1.5 text-sm hover:bg-muted/60"
            >
              <input
                type="checkbox"
                checked={selectedMembers.includes(member.id)}
                onChange={() => toggleMember(member.id)}
                className="h-4 w-4 rounded border-slate-300 text-blue-600"
              />
              <span className="truncate font-medium">{member.name}</span>
              <span className="ml-auto text-xs text-muted-foreground">
                {member.role}
              </span>
            </label>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-end gap-2.5 border-t border-border pt-4">
        <Button type="button" variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit">
          {editingProject ? "Save Changes" : "Create Project"}
        </Button>
      </div>
    </form>
  );
}

export function ProjectFormModal({
  open,
  onClose,
  editingProject,
}: ProjectFormModalProps) {
  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title={editingProject ? "Edit Project" : "Create New Project"}
      description="Configure project metadata, timeline, manager, and assigned team members."
      size="lg"
    >
      {open && (
        <ProjectFormContent
          key={editingProject?.id ?? "new-project"}
          onClose={onClose}
          editingProject={editingProject}
        />
      )}
    </ModalDialog>
  );
}
