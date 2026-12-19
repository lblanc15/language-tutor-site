"use client";

import { useState } from "react";
import { Check, UserPlus } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useAdminBusy } from "@/app/admin/_components/AdminBusyContext";
import { AdminDialog, AdminDialogFooterActions } from "@/app/admin/_components/AdminDialog";
import { ADMIN_PRIMARY_BUTTON_CLASS } from "@/app/admin/_components/AdminUI";
import { Button } from "@/components/ui/button";
import { readJsonResponse } from "@/lib/utils";

export function EnrollmentCohortButton({
  enrollmentUuid,
  batchName,
  initialIsEnrolled,
  canConfirm,
  disabledReason,
}: {
  enrollmentUuid: string;
  batchName: string | null;
  initialIsEnrolled: boolean;
  canConfirm: boolean;
  disabledReason?: string;
}) {
  const router = useRouter();
  const [isEnrolled, setIsEnrolled] = useState(initialIsEnrolled);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const { isAnyBusy, setBusy } = useAdminBusy("cohort-status");

  const nextValue = !isEnrolled;

  const handleConfirm = async () => {
    if (saving || isAnyBusy) return;
    setSaving(true);
    setBusy(true);
    setError("");

    try {
      const response = await fetch(`/api/admin/enrollments/${enrollmentUuid}/cohort`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enrolled: nextValue }),
      });

      const payload = await readJsonResponse<{
        error?: string;
        isEnrolled?: boolean;
      }>(response);

      if (!response.ok || typeof payload?.isEnrolled !== "boolean") {
        setError(payload?.error ?? "Unable to update cohort status.");
        return;
      }

      setIsEnrolled(payload.isEnrolled);
      setConfirmOpen(false);
      toast.success(
        payload.isEnrolled
          ? `Student marked as enrolled${batchName ? ` (${batchName})` : ""}.`
          : "Enrollment status reverted to pending.",
      );
      router.refresh();
    } catch {
      setError("Unable to update cohort status.");
    } finally {
      setSaving(false);
      setBusy(false);
    }
  };

  return (
    <>
      <Button
        type="button"
        variant={isEnrolled ? "outline" : "default"}
        disabled={isAnyBusy || (!isEnrolled && !canConfirm)}
        title={!isEnrolled && !canConfirm ? disabledReason : undefined}
        onClick={() => {
          setError("");
          setConfirmOpen(true);
        }}
        className={
          isEnrolled
            ? "h-9 gap-1.5 rounded-lg border-emerald-200 bg-emerald-50 px-3.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 hover:text-emerald-900"
            : `h-9 gap-1.5 px-3.5 text-xs ${ADMIN_PRIMARY_BUTTON_CLASS} disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500`
        }
      >
        {isEnrolled ? (
          <Check className="size-4" aria-hidden="true" />
        ) : (
          <UserPlus className="size-4" aria-hidden="true" />
        )}
        {isEnrolled ? "Enrolled" : "Confirm Enrollment"}
      </Button>

      <AdminDialog
        open={confirmOpen}
        onOpenChange={(open) => {
          if (!open) setConfirmOpen(false);
        }}
        title={isEnrolled ? "Revert Enrollment Status?" : "Confirm Enrollment?"}
        description={
          isEnrolled
            ? "This will revert the enrollment status back to Pending."
            : `This will mark the student as Enrolled${batchName ? ` for ${batchName}` : ""}.`
        }
        error={error}
        busy={saving}
        footer={
          <AdminDialogFooterActions
            busy={saving}
            confirmLabel={isEnrolled ? "Revert to Pending" : "Confirm Enrollment"}
            busyLabel="Updating..."
            onCancel={() => setConfirmOpen(false)}
            onConfirm={() => void handleConfirm()}
          />
        }
      />
    </>
  );
}
