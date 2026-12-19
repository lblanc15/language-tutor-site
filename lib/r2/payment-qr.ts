import "server-only";

import { and, eq } from "drizzle-orm";
import { z } from "zod";
import type { getDb } from "@/lib/db";
import { paymentMethodQrs } from "@/lib/db/schema";
import { storagePort } from "@/lib/ports";

const MAX_QR_FILE_BYTES = 2 * 1024 * 1024; // 2 MB

const ALLOWED_QR_MIME_TYPES: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
};

export const qrSlotSchema = z.object({
  slotKey: z.string().min(1).max(60),
  kind: z.enum(["down_payment", "installment"]),
  tuitionPlanId: z.number().int().positive().nullable(),
  sequence: z.number().int().min(1).max(12),
  amount: z.number().int().min(0).max(1_000_000),
  existingQrId: z.number().int().positive().nullable().optional(),
  remove: z.boolean().optional(),
});

export type IncomingQrSlot = z.infer<typeof qrSlotSchema>;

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
  const key = `payment-methods/${crypto.randomUUID()}.${ext}`;
  await storagePort.put({
    key,
    body: await file.arrayBuffer(),
    contentType: file.type,
  });
  return key;
}

/**
 * Best-effort deletion of a QR code object from R2.
 */
export async function deletePaymentMethodQr(key: string | null | undefined): Promise<void> {
  if (!key) return;
  try {
    await storagePort.delete(key);
  } catch (error) {
    console.error("Unable to delete R2 payment QR object:", key, error);
  }
}

/**
 * Validates and uploads any QR files attached to FormData for the given slot descriptors,
 * then syncs rows in `payment_method_qrs`.
 */
export async function syncPaymentMethodQrSlots({
  db,
  paymentMethodId,
  formData,
  preStatements = [],
}: {
  db: Awaited<ReturnType<typeof getDb>>;
  paymentMethodId: number;
  formData: FormData;
  preStatements?: Array<Parameters<typeof db.batch>[0][number]>;
}): Promise<{ ok: true } | { ok: false; status: number; error: string }> {
  const rawSlots = formData.get("qrSlots");
  if (typeof rawSlots !== "string" || !rawSlots.trim()) {
    if (preStatements.length > 0) {
      await db.batch(preStatements as [typeof preStatements[0], ...typeof preStatements]);
    }
    return { ok: true };
  }

  let parsedSlots: IncomingQrSlot[];
  try {
    const json = JSON.parse(rawSlots) as unknown;
    const result = z.array(qrSlotSchema).max(100).safeParse(json);
    if (!result.success) {
      return { ok: false, status: 400, error: "Invalid QR slot details." };
    }
    parsedSlots = result.data;
  } catch {
    return { ok: false, status: 400, error: "Invalid QR slot payload." };
  }

  const pendingUploads: Array<{ slot: IncomingQrSlot; file: File; ext: string }> = [];
  for (const slot of parsedSlots) {
    const rawFile = formData.get(`qrFile:${slot.slotKey}`);
    if (rawFile instanceof File && rawFile.size > 0) {
      const validation = validateQrCodeFile(rawFile);
      if (!validation.ok) {
        return { ok: false, status: 400, error: validation.error };
      }
      pendingUploads.push({ slot, file: validation.file, ext: validation.ext });
    }
  }

  const uploadedKeysBySlot = new Map<string, string>();
  const newlyUploadedKeys: string[] = [];

  try {
    for (const item of pendingUploads) {
      const key = await uploadPaymentMethodQr(item.file, item.ext);
      uploadedKeysBySlot.set(item.slot.slotKey, key);
      newlyUploadedKeys.push(key);
    }
  } catch (error) {
    await Promise.all(newlyUploadedKeys.map((key) => deletePaymentMethodQr(key)));
    console.error("Unable to upload payment QR code:", error);
    return { ok: false, status: 500, error: "Unable to upload QR code image." };
  }

  const existingRows = await db
    .select()
    .from(paymentMethodQrs)
    .where(eq(paymentMethodQrs.paymentMethodId, paymentMethodId));
  const existingById = new Map(existingRows.map((row) => [row.id, row]));
  const keysToDelete: string[] = [];
  const statements: Array<Parameters<typeof db.batch>[0][number]> = [...preStatements];
  const now = new Date();

  try {
    for (const slot of parsedSlots) {
      const existing = slot.existingQrId ? existingById.get(slot.existingQrId) : undefined;
      const newKey = uploadedKeysBySlot.get(slot.slotKey);

      if (slot.remove && !newKey) {
        if (existing) {
          statements.push(
            db
              .delete(paymentMethodQrs)
              .where(
                and(
                  eq(paymentMethodQrs.id, existing.id),
                  eq(paymentMethodQrs.paymentMethodId, paymentMethodId),
                ),
              ),
          );
          keysToDelete.push(existing.qrCodeKey);
        }
        continue;
      }

      if (newKey) {
        if (existing) {
          statements.push(
            db
              .update(paymentMethodQrs)
              .set({
                amount: slot.amount,
                qrCodeKey: newKey,
                updatedAt: now,
              })
              .where(
                and(
                  eq(paymentMethodQrs.id, existing.id),
                  eq(paymentMethodQrs.paymentMethodId, paymentMethodId),
                ),
              ),
          );
          keysToDelete.push(existing.qrCodeKey);
        } else {
          statements.push(
            db.insert(paymentMethodQrs).values({
              paymentMethodId,
              tuitionPlanId: slot.tuitionPlanId,
              kind: slot.kind,
              sequence: slot.sequence,
              amount: slot.amount,
              qrCodeKey: newKey,
              createdAt: now,
              updatedAt: now,
            }),
          );
        }
        continue;
      }

      if (existing) {
        statements.push(
          db
            .update(paymentMethodQrs)
            .set({
              amount: slot.amount,
              updatedAt: now,
            })
            .where(
              and(
                eq(paymentMethodQrs.id, existing.id),
                eq(paymentMethodQrs.paymentMethodId, paymentMethodId),
              ),
            ),
        );
      }
    }

    if (statements.length > 0) {
      await db.batch(statements as [typeof statements[0], ...typeof statements]);
    }

    await Promise.all(keysToDelete.map((key) => deletePaymentMethodQr(key)));
    return { ok: true };
  } catch (error) {
    await Promise.all(newlyUploadedKeys.map((key) => deletePaymentMethodQr(key)));
    throw error;
  }
}
