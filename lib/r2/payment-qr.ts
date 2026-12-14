import "server-only";

import { getBucket } from "@/lib/r2";

const MAX_QR_FILE_BYTES = 2 * 1024 * 1024; // 2 MB

const ALLOWED_QR_MIME_TYPES: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
};

export type ValidatedQrUpload =
  | { ok: true; file: File; ext: string }
  | { ok: false; error: string };

/**
 * Validates an uploaded payment QR code image file.
 */
export function validateQrCodeFile(file: File): ValidatedQrUpload {
  const ext = ALLOWED_QR_MIME_TYPES[file.type];
  if (!ext) {
    return {
      ok: false,
      error: "QR code must be a PNG, JPG, or WebP image.",
    };
  }
  if (file.size <= 0) {
    return {
      ok: false,
      error: "The uploaded QR code file is empty.",
    };
  }
  if (file.size > MAX_QR_FILE_BYTES) {
    return {
      ok: false,
      error: "QR code image must be 2 MB or smaller.",
    };
  }
  return { ok: true, file, ext };
}

/**
 * Uploads a validated QR code image to R2 and returns its object key.
 */
export async function uploadPaymentMethodQr(file: File, ext: string): Promise<string> {
  const bucket = await getBucket();
  const key = `payment-methods/${crypto.randomUUID()}.${ext}`;
  await bucket.put(key, await file.arrayBuffer(), {
    httpMetadata: { contentType: file.type },
  });
  return key;
}

/**
 * Best-effort deletion of a QR code object from R2.
 */
export async function deletePaymentMethodQr(key: string | null | undefined): Promise<void> {
  if (!key) return;
  try {
    const bucket = await getBucket();
    await bucket.delete(key);
  } catch (error) {
    console.error("Unable to delete R2 payment QR object:", key, error);
  }
}
