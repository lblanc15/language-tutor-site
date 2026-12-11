import { LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export type EnrollmentSettingsDeleteTarget = {
  type: "plan" | "schedule" | "proficiency" | "learningReason" | "batch";
  id: number;
};

export function EnrollmentSettingsDeleteDialog({
  target,
  busy,
  onCancel,
  onConfirm,
}: {
  target: EnrollmentSettingsDeleteTarget | null;
  busy: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <Dialog
      open={target !== null}
      onOpenChange={(open) => {
        if (!open && !busy) onCancel();
      }}
    >
      <DialogContent className="w-full border border-slate-200 bg-white p-0 font-body sm:max-w-lg">
        <div className="border-b border-slate-200 px-6 pb-5 pr-12 pt-6 sm:px-7 sm:pr-14">
          <DialogHeader>
            <DialogTitle className="font-heading text-lg font-bold text-blue-950">Confirm removal</DialogTitle>
            <DialogDescription className="text-sm leading-relaxed text-slate-600">
              Are you sure you want to remove this item? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
        </div>
        <DialogFooter className="mx-0 mb-0 mt-0 rounded-b-xl border-t border-slate-200 bg-slate-50 px-6 py-4 sm:px-7">
          <Button
            type="button"
            disabled={busy}
            variant="outline"
            className="border-slate-300 text-slate-700 hover:bg-slate-100 disabled:opacity-100"
            onClick={onCancel}
          >
            Cancel
          </Button>
          <Button
            type="button"
            disabled={busy || target === null}
            className="bg-red-800 text-white hover:bg-red-900 disabled:opacity-100"
            onClick={onConfirm}
          >
            {busy && <LoaderCircle size={16} className="animate-spin" aria-hidden="true" />}
            {busy ? "Removing..." : "Remove"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
