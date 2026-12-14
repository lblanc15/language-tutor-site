import { AdminDialog, AdminDialogFooterActions } from "@/app/admin/_components/AdminDialog";

export type EnrollmentSettingsDeleteTarget = {
  type: "plan" | "schedule" | "proficiency" | "learningReason" | "paymentMethod" | "batch";
  id: number;
};

export function EnrollmentSettingsDeleteDialog({
  target,
  busy,
  error,
  onCancel,
  onConfirm,
}: {
  target: EnrollmentSettingsDeleteTarget | null;
  busy: boolean;
  error?: string;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <AdminDialog
      open={target !== null}
      onOpenChange={(open) => {
        if (!open) onCancel();
      }}
      title="Confirm removal"
      description="Are you sure you want to remove this item? This action cannot be undone."
      error={error}
      busy={busy}
      footer={
        <AdminDialogFooterActions
          busy={busy}
          confirmLabel="Remove"
          busyLabel="Removing..."
          confirmDisabled={target === null}
          onCancel={onCancel}
          onConfirm={onConfirm}
        />
      }
    />
  );
}
