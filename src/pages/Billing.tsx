import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  CheckCircle2,
  CreditCard,
  Download,
  Plus,
  ShieldAlert,
  Sparkles,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import type { z } from "zod";
import { usePermissions } from "../features/permissions/hooks/usePermissions";
import { useWorkspaceData } from "../hooks/useWorkspaceData";
import { useWorkspaceStore } from "../stores/workspaceStore";
import { useAppDataStore } from "../stores/appDataStore";
import {
  getPlanById,
  getPlanPrice,
  SUBSCRIPTION_PLANS,
} from "../services/billingService";
import { exportRowsToCsv, formatDate } from "../lib/formatters";
import { paymentMethodSchema } from "../lib/validationSchemas";
import { AccessDeniedState } from "../components/common/EmptyState";
import { Button } from "../components/ui/button";
import { Badge } from "../components/ui/badge";
import { ModalDialog } from "../components/ui/dialog";
import { ConfirmDialog } from "../components/common/ConfirmDialog";
import type {
  BillingCycle,
  SubscriptionPlanId,
} from "../features/tenants/types/tenant.types";

type CardFormValues = z.infer<typeof paymentMethodSchema>;

function Billing() {
  const { hasPermission } = usePermissions();
  const {
    activeWorkspace,
    workspaceId,
    projects,
    members,
    invoices,
    paymentMethods,
  } = useWorkspaceData();

  const updateSubscription = useWorkspaceStore((s) => s.updateSubscription);
  const updateWorkspace = useWorkspaceStore((s) => s.updateWorkspace);
  const addInvoice = useAppDataStore((s) => s.addInvoice);
  const addPaymentMethod = useAppDataStore((s) => s.addPaymentMethod);
  const setDefaultPaymentMethod = useAppDataStore(
    (s) => s.setDefaultPaymentMethod
  );
  const removePaymentMethod = useAppDataStore((s) => s.removePaymentMethod);

  const [selectedCycle, setSelectedCycle] = useState<BillingCycle>(
    activeWorkspace?.billingCycle ?? "MONTHLY"
  );
  const [addCardOpen, setAddCardOpen] = useState(false);
  const [removingCardId, setRemovingCardId] = useState<string | null>(null);
  const [billingEmail, setBillingEmail] = useState(
    activeWorkspace?.billingEmail ?? ""
  );

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CardFormValues>({
    resolver: zodResolver(paymentMethodSchema),
    defaultValues: {
      brand: "Visa",
      cardholderName: "",
      cardNumber: "",
      expMonth: "12",
      expYear: "2029",
    },
  });

  if (!hasPermission("billing:view") || !activeWorkspace) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-bold text-foreground">
          Subscription & Billing
        </h1>
        <AccessDeniedState
          title="Billing Access Restricted"
          message="Only Workspace Owners and Admins can view billing details."
          requiredRole="ADMIN or OWNER"
        />
      </div>
    );
  }

  const canManage = hasPermission("billing:manage");
  const currentPlan = getPlanById(activeWorkspace.plan);
  const memberLimit =
    currentPlan.maxMembers === "Unlimited" ? 999 : currentPlan.maxMembers;
  const projectLimit =
    currentPlan.maxProjects === "Unlimited" ? 999 : currentPlan.maxProjects;

  const handlePlanChange = (planId: SubscriptionPlanId) => {
    if (!canManage) {
      toast.error("Only Workspace Owners can change subscription plans.");
      return;
    }

    const nextPlan = getPlanById(planId);
    const price = getPlanPrice(nextPlan, selectedCycle);

    updateSubscription(workspaceId, {
      plan: planId,
      billingCycle: selectedCycle,
      autoRenew: planId !== "FREE",
    });

    if (price > 0) {
      const seq = String(invoices.length + 101);
      addInvoice({
        workspaceId,
        invoiceNumber: `INV-${new Date().getFullYear()}-${seq}`,
        date: new Date().toISOString().slice(0, 10),
        amount: price,
        status: "PAID",
        planName: `${nextPlan.name} Plan (${
          selectedCycle === "YEARLY" ? "Yearly" : "Monthly"
        })`,
        period: "Simulated immediate upgrade cycle",
      });
    }

    toast.success(`Simulated switch to ${nextPlan.name} (${selectedCycle}) plan.`);
  };

  const onAddCard = (values: CardFormValues) => {
    addPaymentMethod({
      workspaceId,
      brand: values.brand,
      last4: values.cardNumber.slice(-4),
      expMonth: values.expMonth,
      expYear: values.expYear,
      cardholderName: values.cardholderName,
      isDefault: paymentMethods.length === 0,
    });
    toast.success("Simulated payment method added.");
    reset();
    setAddCardOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Subscription & Billing
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage plan tier, usage limits, invoices, and payment methods for{" "}
            <strong className="text-foreground">{activeWorkspace.name}</strong>.
          </p>
        </div>

        <Badge variant="warning">Simulated Billing — No Real Charges</Badge>
      </div>

      {!canManage && (
        <div className="flex items-center gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-sm text-amber-800 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
          <ShieldAlert size={17} />
          You have view-only billing access. Only the Workspace Owner can modify
          plans or payment cards.
        </div>
      )}

      {/* Current Subscription & Usage Overview */}
      <div className="grid gap-5 lg:grid-cols-3">
        <div className="rounded-xl border border-border bg-card p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Current Plan
          </p>
          <div className="mt-2 flex items-baseline gap-2">
            <h2 className="text-2xl font-bold">{currentPlan.name}</h2>
            <span className="text-sm text-muted-foreground">
              ${getPlanPrice(currentPlan, activeWorkspace.billingCycle)}/
              {activeWorkspace.billingCycle === "YEARLY" ? "yr" : "mo"}
            </span>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            {currentPlan.tagline}
          </p>

          <div className="mt-4 flex items-center justify-between border-t border-border pt-3 text-xs">
            <span className="text-muted-foreground">Auto-renew</span>
            <label className="flex cursor-pointer items-center gap-2 font-medium">
              <input
                type="checkbox"
                disabled={!canManage}
                checked={activeWorkspace.autoRenew}
                onChange={(e) => {
                  updateSubscription(workspaceId, {
                    autoRenew: e.target.checked,
                  });
                  toast.success(
                    e.target.checked ? "Auto-renew enabled." : "Auto-renew paused."
                  );
                }}
                className="h-4 w-4 rounded border-slate-300 text-blue-600"
              />
              {activeWorkspace.autoRenew ? "Enabled" : "Paused"}
            </label>
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card p-5 lg:col-span-2">
          <h3 className="font-semibold text-foreground">Usage Overview</h3>
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            <div>
              <div className="flex justify-between text-xs">
                <span className="text-muted-foreground">Team Seats</span>
                <span className="font-semibold">
                  {members.length} / {currentPlan.maxMembers}
                </span>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-blue-600"
                  style={{
                    width: `${Math.min(
                      100,
                      Math.round((members.length / memberLimit) * 100)
                    )}%`,
                  }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs">
                <span className="text-muted-foreground">Projects</span>
                <span className="font-semibold">
                  {projects.length} / {currentPlan.maxProjects}
                </span>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-emerald-600"
                  style={{
                    width: `${Math.min(
                      100,
                      Math.round((projects.length / projectLimit) * 100)
                    )}%`,
                  }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs">
                <span className="text-muted-foreground">File Storage</span>
                <span className="font-semibold">
                  1.8 GB / {currentPlan.storageGb} GB
                </span>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-violet-600"
                  style={{
                    width: `${Math.max(
                      4,
                      Math.round((1.8 / currentPlan.storageGb) * 100)
                    )}%`,
                  }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Available Plans */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">Available Plans</h2>
          <div className="flex items-center rounded-lg border border-border bg-card p-0.5">
            {(["MONTHLY", "YEARLY"] as const).map((cycle) => (
              <button
                key={cycle}
                type="button"
                onClick={() => setSelectedCycle(cycle)}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                  selectedCycle === cycle
                    ? "bg-blue-600 text-white"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {cycle === "MONTHLY" ? "Monthly" : "Yearly (Save 20%)"}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          {SUBSCRIPTION_PLANS.map((plan) => {
            const isCurrent = activeWorkspace.plan === plan.id;
            const price = getPlanPrice(plan, selectedCycle);
            return (
              <div
                key={plan.id}
                className={`flex flex-col justify-between rounded-xl border p-5 ${
                  isCurrent
                    ? "border-blue-500 bg-blue-50/40 dark:bg-blue-950/20"
                    : "border-border bg-card"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-bold">{plan.name}</h3>
                    {isCurrent ? (
                      <Badge variant="info">Current Plan</Badge>
                    ) : plan.highlighted ? (
                      <Badge variant="purple">
                        <Sparkles size={11} /> Popular
                      </Badge>
                    ) : null}
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {plan.tagline}
                  </p>

                  <p className="mt-4 text-3xl font-bold">
                    ${price}
                    <span className="text-sm font-normal text-muted-foreground">
                      /{selectedCycle === "YEARLY" ? "year" : "month"}
                    </span>
                  </p>

                  <ul className="mt-4 space-y-2 text-sm">
                    {plan.features.map((f) => (
                      <li key={f} className="flex items-center gap-2">
                        <CheckCircle2
                          size={15}
                          className="shrink-0 text-emerald-600"
                        />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Button
                  type="button"
                  variant={isCurrent ? "outline" : "default"}
                  disabled={isCurrent || !canManage}
                  onClick={() => handlePlanChange(plan.id)}
                  className="mt-6 w-full"
                >
                  {isCurrent
                    ? "Active Plan"
                    : price > getPlanPrice(currentPlan, selectedCycle)
                    ? `Upgrade to ${plan.name}`
                    : `Switch to ${plan.name}`}
                </Button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Payment Methods & Subscription Settings */}
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="rounded-xl border border-border bg-card p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-semibold">Payment Methods (Simulated)</h2>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={!canManage}
              onClick={() => setAddCardOpen(true)}
            >
              <Plus size={14} /> Add Card
            </Button>
          </div>

          {paymentMethods.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              No simulated cards saved.
            </p>
          ) : (
            <div className="space-y-3">
              {paymentMethods.map((pm) => (
                <div
                  key={pm.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border p-3"
                >
                  <div className="flex items-center gap-3">
                    <CreditCard size={18} className="text-blue-600" />
                    <div>
                      <p className="text-sm font-semibold">
                        {pm.brand} •••• {pm.last4}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {pm.cardholderName} • Exp {pm.expMonth}/{pm.expYear}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {pm.isDefault ? (
                      <Badge variant="success">Default</Badge>
                    ) : (
                      <Button
                        type="button"
                        size="xs"
                        variant="outline"
                        disabled={!canManage}
                        onClick={() => {
                          setDefaultPaymentMethod(workspaceId, pm.id);
                          toast.success("Updated default payment method.");
                        }}
                      >
                        Set Default
                      </Button>
                    )}
                    <button
                      type="button"
                      disabled={!canManage}
                      onClick={() => setRemovingCardId(pm.id)}
                      className="rounded-md p-1.5 text-muted-foreground hover:bg-rose-50 hover:text-rose-600 disabled:opacity-40"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-border bg-card p-5">
          <h2 className="font-semibold">Subscription Settings</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Configure billing contact email for simulated receipts.
          </p>
          <div className="mt-4 space-y-3">
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-muted-foreground">
                Billing Email
              </label>
              <div className="flex gap-2">
                <input
                  type="email"
                  disabled={!canManage}
                  value={billingEmail}
                  onChange={(e) => setBillingEmail(e.target.value)}
                  placeholder="finance@company.io"
                  className="flex-1 rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none"
                />
                <Button
                  type="button"
                  disabled={!canManage}
                  onClick={() => {
                    updateWorkspace(workspaceId, {
                      name: activeWorkspace.name,
                      description: activeWorkspace.description,
                      billingEmail,
                    });
                    toast.success("Billing contact email updated.");
                  }}
                >
                  Save
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Billing History */}
      <div className="overflow-hidden rounded-xl border border-border bg-card">
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <h2 className="font-semibold">Billing History</h2>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              exportRowsToCsv(
                `${activeWorkspace.slug}-invoices.csv`,
                ["Invoice #", "Date", "Plan", "Period", "Amount (USD)", "Status"],
                invoices.map((inv) => [
                  inv.invoiceNumber,
                  inv.date,
                  inv.planName,
                  inv.period,
                  inv.amount,
                  inv.status,
                ])
              );
              toast.success("Exported billing history CSV.");
            }}
          >
            <Download size={14} /> Export CSV
          </Button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border bg-muted/40 text-xs uppercase text-muted-foreground">
              <tr>
                <th className="px-4 py-3">Invoice</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Plan & Period</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {invoices.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-4 py-8 text-center text-muted-foreground"
                  >
                    No invoices generated yet.
                  </td>
                </tr>
              ) : (
                invoices.map((inv) => (
                  <tr key={inv.id}>
                    <td className="px-4 py-3 font-mono text-xs font-semibold">
                      {inv.invoiceNumber}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {formatDate(inv.date)}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium">{inv.planName}</p>
                      <p className="text-xs text-muted-foreground">
                        {inv.period}
                      </p>
                    </td>
                    <td className="px-4 py-3 font-semibold">${inv.amount}</td>
                    <td className="px-4 py-3">
                      <Badge variant="success">{inv.status}</Badge>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Card Modal */}
      <ModalDialog
        open={addCardOpen}
        onClose={() => setAddCardOpen(false)}
        title="Add Simulated Payment Card"
        description="Test-only card entry — do not enter real financial details."
        size="sm"
      >
        <form onSubmit={handleSubmit(onAddCard)} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-muted-foreground">
              Card Brand
            </label>
            <select
              className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none"
              {...register("brand")}
            >
              <option value="Visa">Visa</option>
              <option value="Mastercard">Mastercard</option>
              <option value="Amex">Amex</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-muted-foreground">
              Cardholder Name
            </label>
            <input
              placeholder="Alex Rivera"
              className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none"
              {...register("cardholderName")}
            />
            {errors.cardholderName && (
              <p className="mt-1 text-xs text-rose-600">
                {errors.cardholderName.message}
              </p>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-muted-foreground">
              Simulated 16-Digit Card Number
            </label>
            <input
              maxLength={16}
              placeholder="4242424242424242"
              className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none"
              {...register("cardNumber")}
            />
            {errors.cardNumber && (
              <p className="mt-1 text-xs text-rose-600">
                {errors.cardNumber.message}
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-muted-foreground">
                Exp Month
              </label>
              <input
                placeholder="08"
                className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none"
                {...register("expMonth")}
              />
              {errors.expMonth && (
                <p className="mt-1 text-xs text-rose-600">
                  {errors.expMonth.message}
                </p>
              )}
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-muted-foreground">
                Exp Year
              </label>
              <input
                placeholder="2029"
                className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none"
                {...register("expYear")}
              />
              {errors.expYear && (
                <p className="mt-1 text-xs text-rose-600">
                  {errors.expYear.message}
                </p>
              )}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setAddCardOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit">Save Card</Button>
          </div>
        </form>
      </ModalDialog>

      <ConfirmDialog
        open={Boolean(removingCardId)}
        onClose={() => setRemovingCardId(null)}
        onConfirm={() => {
          if (!removingCardId) return;
          removePaymentMethod(removingCardId);
          toast.success("Payment method removed.");
          setRemovingCardId(null);
        }}
        title="Remove Payment Method"
        description="Are you sure you want to remove this simulated payment card?"
        confirmLabel="Remove Card"
      />
    </div>
  );
}

export default Billing;

