"use client";

import { useState } from "react";
import { Download, Maximize2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export function PaymentQrActions({
  referenceId,
  paymentMethod,
  qrId,
  label,
}: {
  referenceId: string;
  paymentMethod: string;
  qrId?: number;
  label?: string;
}) {
  const [fullViewOpen, setFullViewOpen] = useState(false);
  const qrSrc = qrId
    ? `/api/enrollment/pay/${referenceId}/qr?qrId=${qrId}`
    : `/api/enrollment/pay/${referenceId}/qr`;
  const downloadHref = qrId ? `${qrSrc}&download=1` : `${qrSrc}?download=1`;

  return (
    <>
      <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setFullViewOpen(true)}
          className="h-9 gap-1.5 rounded-lg border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <Maximize2 className="size-3.5" aria-hidden="true" />
          View Full
        </Button>
        <a
          href={downloadHref}
          download
          className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-red-800 px-3.5 font-body text-xs font-semibold text-white shadow-xs transition-colors hover:bg-red-700"
        >
          <Download className="size-3.5" aria-hidden="true" />
          Download QR
        </a>
      </div>

      <Dialog open={fullViewOpen} onOpenChange={setFullViewOpen}>
        <DialogContent className="border border-slate-200 bg-white p-5 font-body sm:max-w-lg">
          <DialogHeader className="text-center sm:text-center">
            <DialogTitle className="font-heading text-base font-bold text-blue-950">
              {label ? `${paymentMethod} — ${label}` : `${paymentMethod} QR Code`}
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              Scan directly or take a screenshot of this QR code.
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-center rounded-xl border border-slate-200 bg-white p-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={qrSrc}
              alt={`${paymentMethod} full payment QR code`}
              className="max-h-[70vh] w-full max-w-sm object-contain"
            />
          </div>
          <div className="flex justify-center gap-2.5 pt-1">
            <a
              href={downloadHref}
              download
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-red-800 px-4 font-body text-xs font-semibold text-white shadow-xs transition-colors hover:bg-red-700"
            >
              <Download className="size-3.5" aria-hidden="true" />
              Download QR
            </a>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setFullViewOpen(false)}
              className="h-9 rounded-lg border-slate-300 px-4 text-xs font-semibold text-slate-700"
            >
              Close
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
