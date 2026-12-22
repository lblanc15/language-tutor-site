"use client";

import { useState } from "react";
import { LoaderCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useAdminBusy } from "@/app/admin/_components/AdminBusyContext";
import { AdminDialog, AdminDialogFooterActions } from "@/app/admin/_components/AdminDialog";
import { Button } from "@/components/ui/button";
import type { EnrollmentSlotStatus } from "@/lib/db/schema";
import { readJsonResponse } from "@/lib/utils";
import {
  getAvailableSlotActions,
  SLOT_ACTION_CONFIGS,
  type SlotAction,
  type SlotActionConfig,
} from "./slot-actions";

type PendingConfirm = {
  config: SlotActionConfig;
  title: string;
  description: string;
  confirmLabel: string;
  overrideCapacity: boolean;
};

export function EnrollmentSlotActions({
  enrollmentUuid,
  slotStatus,
  isFullyPaid,
}: {
  enrollmentUuid: string;
  slotStatus: EnrollmentSlotStatus;
  isFullyPaid: boolean;
}) {
  const router = useRouter();
  const [busyAction, setBusyAction] = useState<SlotAction | null>(null);
  const [pendingConfirm, setPendingConfirm] = useState<PendingConfirm | null>(null);
  const { isAnyBusy, setBusy } = useAdminBusy("slot-status");

  const actions = getAvailableSlotActions(slotStatus, isFullyPaid);
  if (actions.length === 0) return null;

  const executeAction = async (config: SlotActionConfig, overrideCapacity: boolean) => {
    if (busyAction !== null || isAnyBusy) return;

    setBusyAction(config.action);
    setBusy(true);

    try {
      const response = await fetch(`/api/admin/enrollments/${enrollmentUuid}/slot`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: config.action, overrideCapacity }),
      });
      const payload = await readJsonResponse<{
        error?: string;
        code?: string;
        slotStatus?: EnrollmentSlotStatus;
      }>(response);

      if (response.status === 409 && payload?.code === "CAPACITY_FULL" && !overrideCapacity) {
        setPendingConfirm({
          config,
          title: "Schedule at capacity",
          description: `${payload.error ?? "This schedule is currently full."} Proceed anyway and exceed the maximum slot limit?`,
          confirmLabel: "Proceed & Override",
          overrideCapacity: true,
        });
        return;
      }

      if (!response.ok) {
        toast.error(payload?.error ?? "Unable to update slot status.");
        if (payload?.slotStatus) router.refresh();
        return;
      }

      setPendingConfirm(null);
      toast.success(config.successMessage);
      router.refresh();
    } catch {
      toast.error("Unable to update slot status.");
    } finally {
      setBusyAction(null);
      setBusy(false);
    }
  };

  const handleActionClick = (config: SlotActionConfig) => {
    if (config.confirmMessage) {
      setPendingConfirm({
        config,
        title: config.label,
        description: config.confirmMessage,
        confirmLabel: config.label,
        overrideCapacity: false,
      });
      return;
    }
    void executeAction(config, false);
  };

  return (
    <>
      {actions.map((actionKey) => {
        const config = SLOT_ACTION_CONFIGS[actionKey];
        const Icon = config.icon;
        const isBusy = busyAction === config.action;

        return (
          <Button
            key={config.action}
            type="button"
            variant={config.variant}
            size="sm"
            disabled={busyAction !== null || isAnyBusy}
            onClick={() => handleActionClick(config)}
            className={`h-9 shrink-0 gap-1.5 whitespace-nowrap rounded-lg px-3 text-xs font-semibold disabled:opacity-50 ${config.className}`}
          >
            {isBusy ? (
              <LoaderCircle className="size-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Icon className="size-3.5" aria-hidden="true" />
            )}
            {config.label}
          </Button>
        );
      })}

      <AdminDialog
        open={pendingConfirm !== null}
        onOpenChange={(open) => {
          if (!open && busyAction === null) setPendingConfirm(null);
        }}
        title={pendingConfirm?.title ?? "Confirm action"}
        description={pendingConfirm?.description ?? ""}
        busy={busyAction !== null}
        onSubmit={(event) => {
          event.preventDefault();
          if (pendingConfirm) {
            void executeAction(pendingConfirm.config, pendingConfirm.overrideCapacity);
          }
        }}
        footer={
          <AdminDialogFooterActions
            busy={busyAction !== null}
            confirmType="submit"
            confirmLabel={pendingConfirm?.confirmLabel ?? "Confirm"}
            busyLabel="Processing..."
            onCancel={() => setPendingConfirm(null)}
          />
        }
      >
        <p className="text-xs text-slate-500">
          {pendingConfirm?.overrideCapacity
            ? "Existing students will keep their slots. You can adjust the schedule limit anytime in Enrollment Settings."
            : "This action updates the student's reservation immediately."}
        </p>
      </AdminDialog>
    </>
  );
}
