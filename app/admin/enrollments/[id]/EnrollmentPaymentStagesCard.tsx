"use client";

import { useState } from "react";
import { BadgeCheck, Check, LoaderCircle, Mail, Send } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useAdminBusy } from "@/app/admin/_components/AdminBusyContext";
import { ADMIN_CARD_CLASS } from "@/app/admin/_components/AdminUI";
import { Button } from "@/components/ui/button";
import { formatTuitionRate, readJsonResponse } from "@/lib/utils";

export type PaymentStageItem = {
  kind: "down_payment" | "installment";
  sequence: number;
  label: string;
  amount: number;
  dueSession?: number | null;
  referenceId: string | null;
  emailSentAt: string | null;
  isPaid: boolean;
};

export function EnrollmentPaymentStagesCard({
  enrollmentUuid,
  isFullyPaid,
  initialStages,
}: {
  enrollmentUuid: string;
  isFullyPaid: boolean;
  initialStages: PaymentStageItem[];
}) {
  const router = useRouter();
  const [stages, setStages] = useState<PaymentStageItem[]>(initialStages);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const { isAnyBusy, setBusy } = useAdminBusy("payment-stages");

  const handleSendEmail = async (stage: PaymentStageItem) => {
    if (busyKey !== null || isAnyBusy) return;
    const key = `send-${stage.kind}-${stage.sequence}`;
    setBusyKey(key);
    setBusy(true);

    try {
      const response = await fetch(`/api/admin/enrollments/${enrollmentUuid}/send-payment-email`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: stage.kind, sequence: stage.sequence }),
      });
      const payload = await readJsonResponse<{
        error?: string;
        link?: {
          referenceId: string;
          emailSentAt: string;
          isPaid: boolean;
        };
      }>(response);

      if (!response.ok || !payload?.link) {
        toast.error(payload?.error ?? "Unable to generate payment link.");
        return;
      }

      setStages((current) =>
        current.map((item) =>
          item.kind === stage.kind && item.sequence === stage.sequence
            ? {
                ...item,
                referenceId: payload.link!.referenceId,
                emailSentAt: payload.link!.emailSentAt,
                isPaid: payload.link!.isPaid,
              }
            : item,
        ),
      );
      toast.success(`${stage.label} email sent.`);
      router.refresh();
    } catch {
      toast.error("Unable to generate payment link.");
    } finally {
      setBusyKey(null);
      setBusy(false);
    }
  };

  const handleTogglePaid = async (stage: PaymentStageItem, nextPaid: boolean) => {
    if (busyKey !== null || isAnyBusy) return;
    const key = `paid-${stage.kind}-${stage.sequence}`;
    setBusyKey(key);
    setBusy(true);

    try {
      const response = await fetch(`/api/admin/enrollments/${enrollmentUuid}/payment-stages`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: stage.kind,
          sequence: stage.sequence,
          isPaid: nextPaid,
        }),
      });
      const payload = await readJsonResponse<{
        error?: string;
        isFullyPaid?: boolean;
        isPaid?: boolean;
      }>(response);

      if (!response.ok || typeof payload?.isPaid !== "boolean") {
        toast.error(payload?.error ?? "Unable to update payment stage.");
        return;
      }

      setStages((current) =>
        current.map((item) =>
          item.kind === stage.kind && item.sequence === stage.sequence
            ? { ...item, isPaid: payload.isPaid! }
            : item,
        ),
      );
      toast.success(
        payload.isFullyPaid
          ? `${stage.label} marked paid. Tuition is now fully paid!`
          : payload.isPaid
            ? `${stage.label} marked as paid.`
            : `${stage.label} marked as unpaid.`,
      );
      router.refresh();
    } catch {
      toast.error("Unable to update payment stage.");
    } finally {
      setBusyKey(null);
      setBusy(false);
    }
  };

  return (
    <section className={`${ADMIN_CARD_CLASS} border-slate-200 p-5 sm:p-6`}>
      <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <h2 className="font-heading text-base font-bold text-blue-950">
            Payments
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Send payment instructions and verify each stage in order.
          </p>
        </div>
        <Mail className="size-4 shrink-0 text-red-800" aria-hidden="true" />
      </div>

      <ul className="mt-4 space-y-3">
        {stages.map((stage, index) => {
          const sendKey = `send-${stage.kind}-${stage.sequence}`;
          const paidKey = `paid-${stage.kind}-${stage.sequence}`;
          const isSending = busyKey === sendKey;
          const isTogglingPaid = busyKey === paidKey;
          const stageIsPaid = isFullyPaid || stage.isPaid;
          const prevStagePaid = index === 0 || isFullyPaid || stages[index - 1].isPaid;
          const nextStagePaid = index < stages.length - 1 && (isFullyPaid || stages[index + 1].isPaid);
          const isLastStage = index === stages.length - 1;
          const sentDate = stage.emailSentAt
            ? new Date(stage.emailSentAt).toLocaleDateString(undefined, {
                month: "short",
                day: "numeric",
              })
            : null;

          return (
            <li
              key={`${stage.kind}-${stage.sequence}`}
              className="flex flex-col gap-2.5 rounded-lg border border-slate-200 bg-slate-50/60 px-3 py-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    <p className="text-xs font-semibold text-blue-950">{stage.label}</p>
                    <span className="text-xs font-bold text-red-800">
                      {formatTuitionRate(stage.amount)}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    {stage.dueSession ? `Due on or before Session ${stage.dueSession} · ` : ""}
                    {stageIsPaid
                      ? "Paid"
                      : sentDate
                        ? `Email sent ${sentDate}`
                        : !prevStagePaid
                          ? "Waiting for previous stage"
                          : "Not sent yet"}
                  </p>
                </div>

                {stageIsPaid && (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                    <Check className="size-3" aria-hidden="true" />
                    Paid
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {!stageIsPaid && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={busyKey !== null || isAnyBusy || !prevStagePaid}
                    title={!prevStagePaid ? "Mark the previous stage as paid first" : undefined}
                    onClick={() => void handleSendEmail(stage)}
                    className="h-7 gap-1 rounded-md border-slate-300 bg-white px-2.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
                  >
                    {isSending ? (
                      <LoaderCircle className="size-3 animate-spin" aria-hidden="true" />
                    ) : (
                      <Send className="size-3" aria-hidden="true" />
                    )}
                    {stage.emailSentAt ? "Resend" : "Send Email"}
                  </Button>
                )}

                {!isLastStage && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={busyKey !== null || isAnyBusy || (!stageIsPaid && !prevStagePaid) || (stageIsPaid && nextStagePaid)}
                    title={
                      !stageIsPaid && !prevStagePaid
                        ? "Mark the previous stage as paid first"
                        : stageIsPaid && nextStagePaid
                          ? "Undo later paid stages first"
                          : undefined
                    }
                    onClick={() => void handleTogglePaid(stage, !stageIsPaid)}
                    className={
                      stageIsPaid
                        ? "h-7 gap-1 rounded-md border-slate-300 bg-white px-2.5 text-[11px] font-semibold text-slate-600 hover:bg-slate-100 disabled:opacity-50"
                        : "h-7 gap-1 rounded-md border-emerald-200 bg-emerald-50 px-2.5 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-100 disabled:opacity-50"
                    }
                  >
                    {isTogglingPaid ? (
                      <LoaderCircle className="size-3 animate-spin" aria-hidden="true" />
                    ) : (
                      <BadgeCheck className="size-3" aria-hidden="true" />
                    )}
                    {stageIsPaid ? "Undo Paid" : "Mark Paid"}
                  </Button>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
