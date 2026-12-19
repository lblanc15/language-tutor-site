"use client";

import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { AlertCircle, CheckCircle2, Upload, X } from "lucide-react";
import { AdminDialog, AdminDialogFooterActions } from "@/app/admin/_components/AdminDialog";
import { ADMIN_INPUT_CLASS } from "@/app/admin/_components/AdminUI";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatTuitionRate } from "@/lib/utils";
import type { PaymentMethodSetting, TuitionPlan } from "./types";

export type QrSlotDraft = {
  slotKey: string;
  kind: "down_payment" | "installment";
  tuitionPlanId: number;
  sequence: number;
  amountInput: string;
  existingQrId: number | null;
  file: File | null;
  previewUrl: string | null;
  remove: boolean;
};

function buildInitialSlots(
  target: PaymentMethodSetting | null,
  tuitionPlans: TuitionPlan[],
): Record<string, QrSlotDraft> {
  const drafts: Record<string, QrSlotDraft> = {};
  const existingQrs = target?.qrs ?? [];

  for (const plan of tuitionPlans) {
    const count = Math.max(1, plan.numberOfPayments);
    const isInstallment = count > 1;

    if (isInstallment) {
      const dpKey = `plan-${plan.id}-dp`;
      const dpExisting = existingQrs.find(
        (qr) => qr.kind === "down_payment" && qr.tuitionPlanId === plan.id,
      );
      drafts[dpKey] = {
        slotKey: dpKey,
        kind: "down_payment",
        tuitionPlanId: plan.id,
        sequence: 1,
        amountInput: String(dpExisting ? dpExisting.amount : plan.downPayment),
        existingQrId: dpExisting?.id ?? null,
        file: null,
        previewUrl: dpExisting?.qrCodeUrl ?? null,
        remove: false,
      };
    }

    const remaining = isInstallment ? Math.max(0, plan.rate - plan.downPayment) : plan.rate;
    const defaultPerPayment = count === 1 ? remaining : Math.floor(remaining / count);

    for (let sequence = 1; sequence <= count; sequence += 1) {
      const slotKey = `plan-${plan.id}-${sequence}`;
      const existing = existingQrs.find(
        (qr) => qr.kind === "installment" && qr.tuitionPlanId === plan.id && qr.sequence === sequence,
      );
      drafts[slotKey] = {
        slotKey,
        kind: "installment",
        tuitionPlanId: plan.id,
        sequence,
        amountInput: String(existing ? existing.amount : defaultPerPayment),
        existingQrId: existing?.id ?? null,
        file: null,
        previewUrl: existing?.qrCodeUrl ?? null,
        remove: false,
      };
    }
  }

  return drafts;
}

export function PaymentMethodSettingsDialog({
  open,
  mode,
  target,
  tuitionPlans,
  saving,
  error,
  onClose,
  onSave,
}: {
  open: boolean;
  mode: "add" | "edit";
  target: PaymentMethodSetting | null;
  tuitionPlans: TuitionPlan[];
  saving: boolean;
  error: string;
  onClose: () => void;
  onSave: (data: {
    name: string;
    slots: Array<{
      slotKey: string;
      kind: "down_payment" | "installment";
      tuitionPlanId: number;
      sequence: number;
      amount: number;
      existingQrId: number | null;
      file: File | null;
      remove: boolean;
    }>;
  }) => void;
}) {
  const [name, setName] = useState(target?.name ?? "");
  const [slots, setSlots] = useState<Record<string, QrSlotDraft>>(() =>
    buildInitialSlots(target, tuitionPlans),
  );
  const [localError, setLocalError] = useState("");
  const objectUrlsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    const objectUrls = objectUrlsRef.current;
    return () => {
      objectUrls.forEach((url) => URL.revokeObjectURL(url));
      objectUrls.clear();
    };
  }, []);

  const handleFileChange = (slotKey: string, event: ChangeEvent<HTMLInputElement>) => {
    const selected = event.target.files?.[0] ?? null;
    if (!selected) return;

    if (!["image/png", "image/jpeg", "image/webp"].includes(selected.type)) {
      setLocalError("QR code must be a PNG, JPG, or WebP image.");
      return;
    }
    if (selected.size > 2 * 1024 * 1024) {
      setLocalError("QR code image must be 2 MB or smaller.");
      return;
    }

    const previewUrl = URL.createObjectURL(selected);
    objectUrlsRef.current.add(previewUrl);
    setLocalError("");
    setSlots((current) => {
      const prev = current[slotKey];
      if (prev?.previewUrl?.startsWith("blob:")) {
        URL.revokeObjectURL(prev.previewUrl);
        objectUrlsRef.current.delete(prev.previewUrl);
      }
      return {
        ...current,
        [slotKey]: {
          ...prev,
          file: selected,
          previewUrl,
          remove: false,
        },
      };
    });
  };

  const handleRemovePreview = (slotKey: string) => {
    setLocalError("");
    setSlots((current) => {
      const prev = current[slotKey];
      if (prev?.previewUrl?.startsWith("blob:")) {
        URL.revokeObjectURL(prev.previewUrl);
        objectUrlsRef.current.delete(prev.previewUrl);
      }
      return {
        ...current,
        [slotKey]: {
          ...prev,
          file: null,
          previewUrl: null,
          remove: Boolean(prev?.existingQrId),
        },
      };
    });
  };

  const handleAmountChange = (slotKey: string, value: string) => {
    setLocalError("");
    setSlots((current) => ({
      ...current,
      [slotKey]: {
        ...current[slotKey],
        amountInput: value,
      },
    }));
  };

  const handleSubmit = () => {
    const trimmedName = name.trim();
    if (!trimmedName) {
      setLocalError("Please enter a payment method name.");
      return;
    }

    const serializedSlots: Array<{
      slotKey: string;
      kind: "down_payment" | "installment";
      tuitionPlanId: number;
      sequence: number;
      amount: number;
      existingQrId: number | null;
      file: File | null;
      remove: boolean;
    }> = [];

    for (const slot of Object.values(slots)) {
      const raw = slot.amountInput.trim();
      const amount = raw === "" ? 0 : Number(raw);
      if (!Number.isInteger(amount) || amount < 0 || amount > 1_000_000) {
        setLocalError("Enter valid whole-number PHP amounts for all QR slots.");
        return;
      }
      serializedSlots.push({
        slotKey: slot.slotKey,
        kind: slot.kind,
        tuitionPlanId: slot.tuitionPlanId,
        sequence: slot.sequence,
        amount,
        existingQrId: slot.existingQrId,
        file: slot.file,
        remove: slot.remove,
      });
    }

    setLocalError("");
    onSave({ name: trimmedName, slots: serializedSlots });
  };

  const visiblePlans = tuitionPlans.filter(
    (plan) => plan.active || (target?.qrs.some((qr) => qr.tuitionPlanId === plan.id) ?? false),
  );

  return (
    <AdminDialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) onClose();
      }}
      title={mode === "add" ? "Add payment method" : "Edit payment method"}
      description="Configure the method name and QR codes for each tuition plan."
      error={localError || error}
      busy={saving}
      size="lg"
      onSubmit={(event) => {
        event.preventDefault();
        handleSubmit();
      }}
      footer={
        <AdminDialogFooterActions
          busy={saving}
          confirmType="submit"
          confirmLabel={mode === "add" ? "Add method" : "Save"}
          busyLabel="Saving..."
          onCancel={onClose}
        />
      }
    >
      <div className="max-h-[65vh] space-y-5 overflow-y-auto pr-1">
        <div className="space-y-1.5">
          <Label htmlFor="payment-method-name" className="text-xs font-semibold text-slate-800">
            Payment method name <span className="text-red-700">*</span>
          </Label>
          <Input
            id="payment-method-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="e.g., GCash, Maya, BPI QR"
            maxLength={100}
            required
            className={ADMIN_INPUT_CLASS}
          />
        </div>

        {/* Per-Plan QRs */}
        <div className="space-y-4">
          {visiblePlans.map((plan) => {
            const count = Math.max(1, plan.numberOfPayments);
            const isInstallment = count > 1;
            const dpSlot = isInstallment ? slots[`plan-${plan.id}-dp`] : undefined;
            const remainingBalance = isInstallment
              ? Math.max(0, plan.rate - plan.downPayment)
              : plan.rate;
            const planSlots = Array.from({ length: count }, (_, idx) => slots[`plan-${plan.id}-${idx + 1}`]).filter(Boolean);
            const assignedBalanceSum = planSlots.reduce((sum, slot) => {
              const n = Number(slot.amountInput.trim() || 0);
              return sum + (Number.isFinite(n) ? n : 0);
            }, 0);
            const diff = remainingBalance - assignedBalanceSum;

            return (
              <div key={plan.id} className="rounded-xl border border-slate-200 bg-white p-4">
                <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 pb-3">
                  <div>
                    <p className="font-heading text-sm font-bold text-blue-950">
                      {plan.name}
                      {!plan.active && (
                        <span className="ml-2 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                          Inactive
                        </span>
                      )}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {isInstallment ? (
                        <>
                          Total: {formatTuitionRate(plan.rate)} · Down payment: {formatTuitionRate(plan.downPayment)} ·{" "}
                          <span className="font-semibold text-blue-950">
                            Remaining balance: {formatTuitionRate(remainingBalance)}
                          </span>
                        </>
                      ) : (
                        <>
                          Full payment ({count} payment):{" "}
                          <span className="font-semibold text-blue-950">
                            {formatTuitionRate(plan.rate)}
                          </span>
                        </>
                      )}
                    </p>
                  </div>
                </div>

                {/* Balance Notification */}
                <div
                  className={`mt-3 flex items-center gap-2 rounded-lg border px-3 py-2 text-xs ${
                    diff === 0
                      ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                      : "border-amber-200 bg-amber-50 text-amber-900"
                  }`}
                >
                  {diff === 0 ? (
                    <CheckCircle2 className="size-4 shrink-0 text-emerald-700" aria-hidden="true" />
                  ) : (
                    <AlertCircle className="size-4 shrink-0 text-amber-700" aria-hidden="true" />
                  )}
                  <span>
                    {diff === 0
                      ? `${isInstallment ? "Remaining balance" : "Full payment"} QR amounts match (${formatTuitionRate(remainingBalance)}).`
                      : `${isInstallment ? "Remaining balance" : "Full payment"} is ${formatTuitionRate(remainingBalance)} · Assigned: ${formatTuitionRate(assignedBalanceSum)} (${formatTuitionRate(Math.abs(diff))} ${diff > 0 ? "left" : "over"}).`}
                  </span>
                </div>

                <div className="mt-3 space-y-3">
                  {dpSlot && (
                    <QrSlotRow
                      label="Down payment"
                      slot={dpSlot}
                      disabled={saving}
                      onAmountChange={(val) => handleAmountChange(dpSlot.slotKey, val)}
                      onFileChange={(ev) => handleFileChange(dpSlot.slotKey, ev)}
                      onRemove={() => handleRemovePreview(dpSlot.slotKey)}
                    />
                  )}
                  {planSlots.map((slot) => (
                    <QrSlotRow
                      key={slot.slotKey}
                      label={isInstallment ? `Payment ${slot.sequence} of ${count}` : "Full payment"}
                      slot={slot}
                      disabled={saving}
                      onAmountChange={(val) => handleAmountChange(slot.slotKey, val)}
                      onFileChange={(ev) => handleFileChange(slot.slotKey, ev)}
                      onRemove={() => handleRemovePreview(slot.slotKey)}
                    />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </AdminDialog>
  );
}

function QrSlotRow({
  label,
  slot,
  disabled,
  onAmountChange,
  onFileChange,
  onRemove,
}: {
  label: string;
  slot: QrSlotDraft;
  disabled: boolean;
  onAmountChange: (value: string) => void;
  onFileChange: (event: ChangeEvent<HTMLInputElement>) => void;
  onRemove: () => void;
}) {
  const inputId = `qr-file-${slot.slotKey}`;
  const amountId = `qr-amount-${slot.slotKey}`;

  return (
    <div className="mt-3 flex flex-col gap-3 rounded-lg border border-slate-200 bg-white p-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-3">
        {slot.previewUrl ? (
          <div className="relative size-16 shrink-0 overflow-hidden rounded-md border border-slate-200 bg-white p-1">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={slot.previewUrl}
              alt={`${label} QR preview`}
              className="size-full object-contain"
            />
          </div>
        ) : (
          <label
            htmlFor={inputId}
            className="flex size-16 shrink-0 cursor-pointer flex-col items-center justify-center rounded-md border border-dashed border-slate-300 bg-slate-50 text-slate-400 hover:border-red-700/50 hover:text-red-800"
            title={`Upload ${label} QR`}
          >
            <Upload className="size-4" aria-hidden="true" />
            <span className="mt-0.5 text-[9px] font-semibold">Upload</span>
          </label>
        )}

        <div className="space-y-1">
          <p className="text-xs font-semibold text-blue-950">{label}</p>
          <div className="flex flex-wrap items-center gap-2">
            <label
              htmlFor={inputId}
              className="inline-flex cursor-pointer items-center gap-1 rounded border border-slate-300 bg-white px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Upload className="size-3" aria-hidden="true" />
              {slot.previewUrl ? "Replace QR" : "Choose QR"}
            </label>
            {slot.previewUrl && (
              <button
                type="button"
                disabled={disabled}
                onClick={onRemove}
                className="inline-flex items-center gap-0.5 text-[11px] font-medium text-red-700 hover:text-red-800"
              >
                <X className="size-3" aria-hidden="true" />
                Remove
              </button>
            )}
          </div>
          <input
            id={inputId}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            disabled={disabled}
            onChange={onFileChange}
            className="sr-only"
          />
        </div>
      </div>

      <div className="w-full sm:w-36">
        <Label htmlFor={amountId} className="text-[11px] font-semibold text-slate-600">
          QR Amount (PHP)
        </Label>
        <Input
          id={amountId}
          type="number"
          min="0"
          max="1000000"
          step="1"
          disabled={disabled}
          value={slot.amountInput}
          onChange={(event) => onAmountChange(event.target.value)}
          className="mt-1 h-9 border-slate-300 bg-slate-50/50 text-sm text-slate-900 focus:border-red-700 focus:ring-2 focus:ring-red-100"
        />
      </div>
    </div>
  );
}
