import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { AlertCircle } from "lucide-react";
import type { z } from "zod";
import AuthInput from "../components/AuthInput";
import { authApi } from "../services/authApi";
import { resetPasswordSchema } from "../../../lib/validationSchemas";

type ResetValues = z.infer<typeof resetPasswordSchema>;

function ResetPassword() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResetValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: {
      token: searchParams.get("token") ?? "",
      newPassword: "",
      confirmPassword: "",
    },
  });

  const onSubmit = async (values: ResetValues) => {
    setServerError(null);
    const res = await authApi.resetPassword(values.token, values.newPassword);

    if (!res.ok) {
      setServerError(res.error || "Password reset failed.");
      return;
    }

    toast.success("Password updated! You can now sign in.");
    navigate("/login", { replace: true });
  };

  return (
    <div>
      <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
        Reset your password
      </h2>
      <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
        Enter your reset token and choose a new secure password.
      </p>

      {serverError && (
        <div className="mt-5 flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{serverError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
        <AuthInput
          label="Reset token"
          placeholder="rst-..."
          error={errors.token?.message}
          {...register("token")}
        />

        <AuthInput
          label="New password"
          type="password"
          placeholder="Min 8 chars, uppercase & number"
          error={errors.newPassword?.message}
          {...register("newPassword")}
        />

        <AuthInput
          label="Confirm new password"
          type="password"
          placeholder="Confirm new password"
          error={errors.confirmPassword?.message}
          {...register("confirmPassword")}
        />

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full rounded-lg bg-blue-600 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-60"
        >
          {isSubmitting ? "Updating..." : "Reset Password"}
        </button>
      </form>

      <p className="mt-6 text-center text-sm">
        <Link to="/login" className="font-semibold text-blue-600 hover:underline">
          Back to login
        </Link>
      </p>
    </div>
  );
}

export default ResetPassword;

