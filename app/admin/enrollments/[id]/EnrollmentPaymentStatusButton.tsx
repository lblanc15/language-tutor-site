"use client";

import { useState } from "react";
import { BadgeCheck, CheckCircle2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useAdminBusy } from "@/app/admin/_components/AdminBusyContext";
import { AdminDialog, AdminDialogFooterActions } from "@/app/admin/_components/AdminDialog";
import { Button } from "@/components/ui/button";
import { readJsonResponse } from "@/lib/utils";

export function EnrollmentPaymentStatusButton({
  enrollmentUuid,
  initialIsFullyPaid,
}: {
  enrollmentUuid: string;
  initialIsFullyPaid: boolean;
}) {
  const router = useRouter();
  const [isFullyPaid, setIsFullyPaid] = useState(initialIsFullyPaid);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const { isAnyBusy, setBusy } = useAdminBusy("payment-status");

  const nextValue = !isFullyPaid;

  const handleConfirm = async () => {
    if (saving || isAnyBusy) return;
    setSaving(true);
    setBusy(true);
    setError("");

    try {
      const response = await fetch(`/api/admin/enrollments/${enrollmentUuid}/payment-status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isFullyPaid: nextValue }),
      });

      const payload = await readJsonResponse<{
        error?: string;
        isFullyPaid?: boolean;
      }>(response);

      if (!response.ok || typeof payload?.isFullyPaid !== "boolean") {
        setError(payload?.error ?? "Unable to update payment status.");
        return;
      }

      setIsFullyPaid(payload.isFullyPaid);
      setConfirmOpen(false);
      toast.success(
        payload.isFullyPaid
          ? "Tuition marked as fully paid. The payment link is now closed."
          : "Tuition payment status reopened. The payment link is active again.",
      );
      router.refresh();
    } catch {
      setError("Unable to update payment status.");
    } finally {
      setSaving(false);
      setBusy(false);
    }
  };

  return (
    <>
      <Button
        type="button"
        variant="outline"
        disabled={isAnyBusy}
        onClick={() => {
          setError("");
          setConfirmOpen(true);
        }}
        className={
          isFullyPaid
            ? "h-9 gap-1.5 rounded-lg border-emerald-200 bg-emerald-50 px-3.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 hover:text-emerald-900"
            : "h-9 gap-1.5 rounded-lg border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        }
      >
        {isFullyPaid ? (
          <CheckCircle2 className="size-4" aria-hidden="true" />
        ) : (
          <BadgeCheck className="size-4" aria-hidden="true" />
        )}
        {isFullyPaid ? "Tuition Fully Paid" : "Mark Tuition Fully Paid"}
      </Button>

      <AdminDialog
        open={confirmOpen}
        onOpenChange={(open) => {
          if (!open) setConfirmOpen(false);
        }}
        title={isFullyPaid ? "Reopen Payment Link?" : "Mark Tuition as Fully Paid?"}
        description={
          isFullyPaid
            ? "This will unmark tuition as fully paid and make the /enrollment/pay link accessible again."
            : "Once marked as fully paid, the student's /enrollment/pay link and QR code will return 404 Not Found and will no longer be accessible."
        }
        error={error}
        busy={saving}
        footer={
          <AdminDialogFooterActions
            busy={saving}
            confirmLabel={isFullyPaid ? "Reopen Payment" : "Confirm Fully Paid"}
            busyLabel="Updating..."
            onCancel={() => setConfirmOpen(false)}
            onConfirm={() => void handleConfirm()}
          />
        }
      />
    </>
  );
}
