import { AdminDialog, AdminDialogFooterActions } from "@/app/admin/_components/AdminDialog";
import { ADMIN_INPUT_CLASS } from "@/app/admin/_components/AdminUI";
import { Input } from "@/components/ui/input";

export function BatchSettingsDialog({
  open,
  mode,
  name,
  startDate,
  error,
  saving,
  onNameChange,
  onStartDateChange,
  onClose,
  onSave,
}: {
  open: boolean;
  mode: "add" | "edit";
  name: string;
  startDate: string;
  error: string;
  saving: boolean;
  onNameChange: (name: string) => void;
  onStartDateChange: (startDate: string) => void;
  onClose: () => void;
  onSave: () => void;
}) {
  return (
    <AdminDialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) onClose();
      }}
      title={mode === "edit" ? "Edit enrollment batch" : "Add enrollment batch"}
      description={
        mode === "edit"
          ? "Change this batch name. Existing requests stay linked to this batch."
          : "The new batch stays inactive if another batch is active. You can activate it from the batch list."
      }
      error={error}
      busy={saving}
      onSubmit={(event) => {
        event.preventDefault();
        onSave();
      }}
      footer={
        <AdminDialogFooterActions
          busy={saving}
          confirmType="submit"
          confirmLabel={mode === "edit" ? "Save changes" : "Add batch"}
          busyLabel={mode === "edit" ? "Saving..." : "Adding..."}
          onCancel={onClose}
        />
      }
    >
      <div className="space-y-4">
        <label className="block space-y-2 text-sm font-semibold text-slate-700">
          Batch name
          <Input
            autoFocus
            maxLength={100}
            disabled={saving}
            value={name}
            onChange={(event) => onNameChange(event.target.value)}
            placeholder="Enter a batch name"
            className={ADMIN_INPUT_CLASS}
          />
        </label>
        <label className="block space-y-2 text-sm font-semibold text-slate-700">
          Batch start date
          <Input
            type="date"
            required
            disabled={saving}
            value={startDate}
            onChange={(event) => onStartDateChange(event.target.value)}
            className={ADMIN_INPUT_CLASS}
          />
        </label>
      </div>
    </AdminDialog>
  );
}
