import { useState } from "react";
import { Link } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { CheckCircle2, AlertCircle, ArrowRight } from "lucide-react";
import type { z } from "zod";
import AuthInput from "../components/AuthInput";
import { authApi } from "../services/authApi";
import { forgotPasswordSchema } from "../../../lib/validationSchemas";

type ForgotValues = z.infer<typeof forgotPasswordSchema>;

function ForgotPassword() {
  const [resetToken, setResetToken] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: "" },
  });

  const onSubmit = async (values: ForgotValues) => {
    setErrorMsg(null);
    const res = await authApi.requestPasswordReset(values.email);

    if (!res.ok) {
      setErrorMsg(res.error || "Unable to send reset link.");
      return;
    }

    setResetToken(res.token ?? null);
    toast.success("Password reset instructions generated.");
  };

  return (
    <div>
      <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
        Forgot password?
      </h2>
      <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
        Enter your account email to receive a password reset link.
      </p>

      {errorMsg && (
        <div className="mt-5 flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {resetToken ? (
        <div className="mt-6 space-y-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200">
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
            <div>
              <p className="font-semibold">Simulated Reset Email Dispatched</p>
              <p className="mt-1 text-xs opacity-90">
                In production, Spring Boot emails this link. Use the token below
                to test the Reset Password screen immediately:
              </p>
              <code className="mt-2 inline-block rounded bg-white/80 px-2 py-1 font-mono text-xs text-slate-900">
                {resetToken}
              </code>
            </div>
          </div>

          <Link
            to={`/reset-password?token=${encodeURIComponent(resetToken)}`}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700"
          >
            Continue to Reset Password
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
          <AuthInput
            label="Email address"
            type="email"
            placeholder="alex@acme.io"
            error={errors.email?.message}
            {...register("email")}
          />

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-lg bg-blue-600 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-60"
          >
            {isSubmitting ? "Sending..." : "Send Reset Link"}
          </button>
        </form>
      )}

      <p className="mt-6 text-center text-sm">
        <Link to="/login" className="font-semibold text-blue-600 hover:underline">
          Back to login
        </Link>
      </p>
    </div>
  );
}

export default ForgotPassword;
