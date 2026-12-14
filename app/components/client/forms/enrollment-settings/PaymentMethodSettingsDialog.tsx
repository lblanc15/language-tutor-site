"use client";

import { useEffect, useState, type ChangeEvent } from "react";
import { Upload, X } from "lucide-react";
import { AdminDialog, AdminDialogFooterActions } from "@/app/admin/_components/AdminDialog";
import { ADMIN_INPUT_CLASS } from "@/app/admin/_components/AdminUI";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { PaymentMethodSetting } from "./types";

export function PaymentMethodSettingsDialog({
  open,
  mode,
  target,
  saving,
  error,
  onClose,
  onSave,
}: {
  open: boolean;
  mode: "add" | "edit";
  target: PaymentMethodSetting | null;
  saving: boolean;
  error: string;
  onClose: () => void;
  onSave: (data: {
    name: string;
    file: File | null;
    removeQrCode: boolean;
  }) => void;
}) {
  const [name, setName] = useState(target?.name ?? "");
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(target?.qrCodeUrl ?? null);
  const [removeQrCode, setRemoveQrCode] = useState(false);
  const [fileError, setFileError] = useState("");

  useEffect(() => {
    return () => {
      if (previewUrl?.startsWith("blob:")) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const selected = event.target.files?.[0] ?? null;
    if (!selected) return;

    if (!["image/png", "image/jpeg", "image/webp"].includes(selected.type)) {
      setFileError("QR code must be a PNG, JPG, or WebP image.");
      return;
    }
    if (selected.size > 2 * 1024 * 1024) {
      setFileError("QR code image must be 2 MB or smaller.");
      return;
    }

    if (previewUrl?.startsWith("blob:")) {
      URL.revokeObjectURL(previewUrl);
    }

    setFileError("");
    setFile(selected);
    setPreviewUrl(URL.createObjectURL(selected));
    setRemoveQrCode(false);
  };

  const handleRemovePreview = () => {
    if (previewUrl?.startsWith("blob:")) {
      URL.revokeObjectURL(previewUrl);
    }
    setFile(null);
    setPreviewUrl(null);
    setRemoveQrCode(Boolean(target?.hasQrCode));
    setFileError("");
  };

  return (
    <AdminDialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) onClose();
      }}
      title={mode === "add" ? "Add payment method" : "Edit payment method"}
      description="Set the payment method name and upload its QR code image (PNG, JPG, or WebP, max 2 MB)."
      error={fileError || error}
      busy={saving}
      onSubmit={(event) => {
        event.preventDefault();
        onSave({ name, file, removeQrCode });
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
      <div className="space-y-4">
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

        <div className="space-y-2">
          <Label htmlFor="payment-method-qr" className="text-xs font-semibold text-slate-800">
            Payment QR code
          </Label>
          {previewUrl ? (
            <div className="flex items-center gap-4 rounded-lg border border-slate-200 bg-slate-50 p-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={previewUrl}
                alt="QR code preview"
                className="size-24 rounded-md border border-slate-200 bg-white object-contain p-1"
              />
              <div className="flex flex-col gap-2">
                <label
                  htmlFor="payment-method-qr"
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 font-body text-xs font-semibold text-slate-700 hover:bg-slate-100"
                >
                  <Upload className="size-3.5" aria-hidden="true" />
                  Replace image
                </label>
                <button
                  type="button"
                  onClick={handleRemovePreview}
                  className="inline-flex items-center gap-1 text-left font-body text-xs font-medium text-red-700 hover:text-red-800"
                >
                  <X className="size-3.5" aria-hidden="true" />
                  Remove QR code
                </button>
              </div>
            </div>
          ) : (
            <label
              htmlFor="payment-method-qr"
              className="flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-lg border border-dashed border-slate-300 bg-slate-50/60 px-4 py-6 text-center transition-colors hover:border-red-700/50 hover:bg-red-50/30"
            >
              <Upload className="size-5 text-slate-400" aria-hidden="true" />
              <span className="font-body text-xs font-semibold text-slate-700">
                Click to upload QR code image
              </span>
              <span className="font-body text-[11px] text-slate-500">
                PNG, JPG, or WebP up to 2 MB
              </span>
            </label>
          )}
          <input
            id="payment-method-qr"
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={handleFileChange}
            className="sr-only"
          />
        </div>
      </div>
    </AdminDialog>
  );
}
