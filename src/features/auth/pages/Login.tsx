import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { AlertCircle, ShieldCheck } from "lucide-react";
import AuthInput from "../components/AuthInput";
import { authApi } from "../services/authApi";
import { useAuthStore } from "../../../stores/authStore";
import { useWorkspaceStore } from "../../../stores/workspaceStore";
import { loginSchema } from "../../../lib/validationSchemas";
import type { z } from "zod";

type LoginFormValues = z.infer<typeof loginSchema>;

function Login() {
  const navigate = useNavigate();
  const rememberedEmail = useAuthStore((s) => s.rememberedEmail);
  const rememberMeDefault = useAuthStore((s) => s.rememberMe);
  const [authError, setAuthError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: rememberedEmail || "alex@acme.io",
      password: "",
      rememberMe: rememberMeDefault,
    },
  });

  const performLogin = async (values: LoginFormValues) => {
    setAuthError(null);
    const res = await authApi.login({
      email: values.email,
      password: values.password,
      rememberMe: values.rememberMe ?? true,
    });

    if (!res.ok) {
      setAuthError(res.error || "Sign in failed.");
      return;
    }

    toast.success(`Welcome back, ${res.user?.name}!`);
    const userWorkspaces = useWorkspaceStore.getState().workspaces;
    if (userWorkspaces.length === 0) {
      navigate("/onboarding/workspace", { replace: true });
    } else {
      navigate("/", { replace: true });
    }
  };

  const quickLogin = (email: string) => {
    setValue("email", email);
    setValue("password", "Password123!");
    void performLogin({ email, password: "Password123!", rememberMe: true });
  };

  return (
    <div>
      <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
        Welcome back
      </h2>
      <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
        Sign in to access your isolated workspaces.
      </p>

      {authError && (
        <div className="mt-5 flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{authError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit(performLogin)} className="mt-6 space-y-4">
        <AuthInput
          label="Email address"
          type="email"
          placeholder="you@example.com"
          error={errors.email?.message}
          {...register("email")}
        />

        <AuthInput
          label="Password"
          type="password"
          placeholder="Enter your password"
          error={errors.password?.message}
          {...register("password")}
        />

        <div className="flex items-center justify-between pt-1">
          <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
            <input
              type="checkbox"
              className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
              {...register("rememberMe")}
            />
            Remember me
          </label>

          <Link
            to="/forgot-password"
            className="text-sm font-medium text-blue-600 hover:underline"
          >
            Forgot password?
          </Link>
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full rounded-lg bg-blue-600 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-60"
        >
          {isSubmitting ? "Signing in..." : "Sign In"}
        </button>
      </form>

      <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-800/50">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
          <ShieldCheck className="h-4 w-4 text-blue-600" />
          Demo Accounts (Multi-Tenant Isolation)
        </div>
        <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => quickLogin("alex@acme.io")}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-left text-xs transition hover:border-blue-400 dark:border-slate-700 dark:bg-slate-900"
          >
            <p className="font-semibold text-slate-800 dark:text-slate-100">
              Alex Rivera
            </p>
            <p className="text-slate-500">3 workspaces (Owner/Admin/Member)</p>
          </button>
          <button
            type="button"
            onClick={() => quickLogin("priya@stellar.dev")}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-left text-xs transition hover:border-blue-400 dark:border-slate-700 dark:bg-slate-900"
          >
            <p className="font-semibold text-slate-800 dark:text-slate-100">
              Priya Nair
            </p>
            <p className="text-slate-500">1 isolated tenant (Stellar)</p>
          </button>
        </div>
      </div>

      <p className="mt-6 text-center text-sm text-slate-500 dark:text-slate-400">
        Don&apos;t have an account?{" "}
        <Link to="/register" className="font-semibold text-blue-600 hover:underline">
          Create account
        </Link>
      </p>
    </div>
  );
}

export default Login;
