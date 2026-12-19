"use client";

import type { FormEvent, ReactNode } from "react";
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
import { ADMIN_CANCEL_BUTTON_CLASS, ADMIN_PRIMARY_BUTTON_CLASS } from "./AdminUI";

export function AdminDialog({
  open,
  onOpenChange,
  title,
  description,
  error,
  busy = false,
  size = "md",
  children,
  footer,
  onSubmit,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: ReactNode;
  error?: string;
  busy?: boolean;
  size?: "md" | "lg";
  children?: ReactNode;
  footer: ReactNode;
  onSubmit?: (event: FormEvent<HTMLFormElement>) => void;
}) {
  const maxWidthClass = size === "lg" ? "sm:max-w-xl" : "sm:max-w-lg";

  const body = (
    <>
      {children && <div className="px-6 py-5 sm:px-7">{children}</div>}
      {error && (
        <p role="alert" className="px-6 pb-4 pt-3 text-sm font-medium text-red-800 sm:px-7">
          {error}
        </p>
      )}
      <DialogFooter className="mx-0 mb-0 mt-0 rounded-b-xl border-t border-slate-200 bg-slate-50 px-6 py-4 sm:px-7">
        {footer}
      </DialogFooter>
    </>
  );

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && busy) return;
        onOpenChange(nextOpen);
      }}
    >
      <DialogContent
        showCloseButton={!busy}
        className={`w-full gap-0 border border-slate-200 bg-white p-0 font-body shadow-lg ${maxWidthClass}`}
      >
        <div className="border-b border-slate-200 px-6 pb-4 pr-12 pt-5 sm:px-7 sm:pr-14">
          <DialogHeader>
            <DialogTitle className="font-heading text-lg font-bold leading-snug text-blue-950">
              {title}
            </DialogTitle>
            <DialogDescription className="font-body text-sm leading-relaxed text-slate-600">
              {description}
            </DialogDescription>
          </DialogHeader>
        </div>
        {onSubmit ? (
          <form
            onSubmit={(event) => {
              if (busy) {
                event.preventDefault();
                return;
              }
              onSubmit(event);
            }}
          >
            {body}
          </form>
        ) : body}
      </DialogContent>
    </Dialog>
  );
}

export function AdminDialogFooterActions({
  busy,
  cancelLabel = "Cancel",
  confirmLabel,
  busyLabel,
  confirmDisabled = false,
  confirmType = "button",
  confirmIcon,
  onCancel,
  onConfirm,
}: {
  busy: boolean;
  cancelLabel?: string;
  confirmLabel: string;
  busyLabel: string;
  confirmDisabled?: boolean;
  confirmType?: "button" | "submit";
  confirmIcon?: ReactNode;
  onCancel: () => void;
  onConfirm?: () => void;
}) {
  return (
    <>
      <Button
        type="button"
        variant="outline"
        disabled={busy}
        className={ADMIN_CANCEL_BUTTON_CLASS}
        onClick={onCancel}
      >
        {cancelLabel}
      </Button>
      <Button
        type={confirmType}
        disabled={busy || confirmDisabled}
        className={ADMIN_PRIMARY_BUTTON_CLASS}
        onClick={onConfirm}
      >
        {busy
          ? <LoaderCircle size={16} className="animate-spin" aria-hidden="true" />
          : confirmIcon}
        {busy ? busyLabel : confirmLabel}
      </Button>
    </>
  );
}
