import { useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Layers, ArrowRight, ArrowLeft } from "lucide-react";
import type { z } from "zod";
import { tenantApi } from "../services/tenantApi";
import { useWorkspaceStore } from "../../../stores/workspaceStore";
import { workspaceSchema } from "../../../lib/validationSchemas";

type CreateWorkspaceValues = z.infer<typeof workspaceSchema>;

function CreateWorkspace() {
  const navigate = useNavigate();
  const workspaces = useWorkspaceStore((s) => s.workspaces);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<CreateWorkspaceValues>({
    resolver: zodResolver(workspaceSchema),
    defaultValues: {
      name: "",
      description: "",
      industry: "B2B Software",
      timezone: "America/Los_Angeles",
      billingEmail: "",
    },
  });

  const onSubmit = async (values: CreateWorkspaceValues) => {
    const created = await tenantApi.createWorkspace({
      name: values.name,
      description: values.description,
      industry: values.industry,
      timezone: values.timezone,
    });
    toast.success(`Workspace "${created.name}" created!`);
    navigate("/", { replace: true });
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6 dark:bg-slate-950">
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-8 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-blue-600 p-2.5 text-white">
              <Layers size={22} />
            </div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-white">
              Create Workspace
            </h1>
          </div>

          {workspaces.length > 0 && (
            <button
              type="button"
              onClick={() => navigate("/workspaces")}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
            >
              <ArrowLeft size={16} />
              Back
            </button>
          )}
        </div>

        <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
          Set up your organization
        </h2>
        <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
          Create an isolated tenant workspace to organize projects, tasks, and
          team roles.
        </p>

        <form onSubmit={handleSubmit(onSubmit)} className="mt-7 space-y-4">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200">
              Workspace Name
            </label>
            <input
              placeholder="Example: Acme Technologies"
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-950"
              {...register("name")}
            />
            {errors.name && (
              <p className="mt-1 text-xs text-rose-600">{errors.name.message}</p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200">
                Industry
              </label>
              <select
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950"
                {...register("industry")}
              >
                <option value="B2B Software">B2B Software</option>
                <option value="Developer Infrastructure">Developer Infrastructure</option>
                <option value="Design & UX">Design & UX</option>
                <option value="FinTech">FinTech</option>
                <option value="Healthcare">Healthcare</option>
                <option value="Consulting">Consulting</option>
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200">
                Timezone
              </label>
              <select
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950"
                {...register("timezone")}
              >
                <option value="America/Los_Angeles">America/Los_Angeles (PT)</option>
                <option value="America/New_York">America/New_York (ET)</option>
                <option value="Europe/London">Europe/London (GMT)</option>
                <option value="Asia/Kolkata">Asia/Kolkata (IST)</option>
                <option value="UTC">UTC</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200">
              Description
            </label>
            <textarea
              placeholder="What is this workspace for?"
              rows={3}
              className="w-full resize-none rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-950"
              {...register("description")}
            />
            {errors.description && (
              <p className="mt-1 text-xs text-rose-600">
                {errors.description.message}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-60"
          >
            {isSubmitting ? "Creating..." : "Create Workspace"}
            <ArrowRight size={17} />
          </button>
        </form>
      </div>
    </div>
  );
}

export default CreateWorkspace;
