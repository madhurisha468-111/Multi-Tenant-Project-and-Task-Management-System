import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { AlertCircle } from "lucide-react";
import type { z } from "zod";
import AuthInput from "../components/AuthInput";
import { authApi } from "../services/authApi";
import { registerSchema } from "../../../lib/validationSchemas";

type RegisterFormValues = z.infer<typeof registerSchema>;

function Register() {
  const navigate = useNavigate();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: "",
      email: "",
      jobTitle: "",
      password: "",
      confirmPassword: "",
    },
  });

  const onSubmit = async (values: RegisterFormValues) => {
    setServerError(null);
    const res = await authApi.register({
      name: values.name,
      email: values.email,
      jobTitle: values.jobTitle,
      password: values.password,
    });

    if (!res.ok) {
      setServerError(res.error || "Could not create account.");
      return;
    }

    toast.success("Account created! Let's set up your first workspace.");
    navigate("/onboarding/workspace", { replace: true });
  };

  return (
    <div>
      <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
        Create your account
      </h2>
      <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
        Get started with your multi-tenant project workspace.
      </p>

      {serverError && (
        <div className="mt-5 flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{serverError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
        <AuthInput
          label="Full name"
          placeholder="Jordan Taylor"
          error={errors.name?.message}
          {...register("name")}
        />

        <AuthInput
          label="Email address"
          type="email"
          placeholder="you@company.com"
          error={errors.email?.message}
          {...register("email")}
        />

        <AuthInput
          label="Role / Job Title"
          placeholder="Product Manager"
          error={errors.jobTitle?.message}
          {...register("jobTitle")}
        />

        <AuthInput
          label="Password"
          type="password"
          placeholder="Min 8 chars, uppercase & number"
          error={errors.password?.message}
          {...register("password")}
        />

        <AuthInput
          label="Confirm password"
          type="password"
          placeholder="Re-enter your password"
          error={errors.confirmPassword?.message}
          {...register("confirmPassword")}
        />

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full rounded-lg bg-blue-600 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-60"
        >
          {isSubmitting ? "Creating account..." : "Create Account"}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-500 dark:text-slate-400">
        Already have an account?{" "}
        <Link to="/login" className="font-semibold text-blue-600 hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}

export default Register;
