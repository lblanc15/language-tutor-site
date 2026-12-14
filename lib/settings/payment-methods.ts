import "server-only";

import { asc, eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { paymentMethodQrs, paymentMethods, type PaymentMethodQrKind } from "@/lib/db/schema";

export type PaymentMethodQrSetting = {
  id: number;
  paymentMethodId: number;
  tuitionPlanId: number | null;
  kind: PaymentMethodQrKind;
  sequence: number;
  amount: number;
  qrCodeUrl: string;
};

export type PaymentMethodAdminSetting = {
  id: number;
  name: string;
  hasQrCode: boolean;
  qrCodeUrl: string | null;
  qrs: PaymentMethodQrSetting[];
  active: boolean;
  sortOrder: number;
};

export type PaymentMethodPublicOption = {
  id: number;
  name: string;
  sortOrder: number;
};

/**
 * Returns all payment methods for admin management, including admin-only QR preview URLs.
 */
export async function getPaymentMethods(): Promise<PaymentMethodAdminSetting[]> {
  const db = await getDb();
  const [rows, qrRows] = await Promise.all([
    db
      .select()
      .from(paymentMethods)
      .orderBy(asc(paymentMethods.sortOrder), asc(paymentMethods.id)),
    db
      .select()
      .from(paymentMethodQrs)
      .orderBy(asc(paymentMethodQrs.sequence), asc(paymentMethodQrs.id)),
  ]);

  const qrsByMethod = new Map<number, PaymentMethodQrSetting[]>();
  for (const qr of qrRows) {
    const existing = qrsByMethod.get(qr.paymentMethodId) ?? [];
    existing.push({
      id: qr.id,
      paymentMethodId: qr.paymentMethodId,
      tuitionPlanId: qr.tuitionPlanId,
      kind: qr.kind,
      sequence: qr.sequence,
      amount: qr.amount,
      qrCodeUrl: `/api/admin/settings/payment-methods/${qr.paymentMethodId}/qr?qrId=${qr.id}&v=${qr.updatedAt.getTime()}`,
    });
    qrsByMethod.set(qr.paymentMethodId, existing);
  }

  return rows.map((row) => {
    const qrs = qrsByMethod.get(row.id) ?? [];
    const hasQrCode = qrs.length > 0 || Boolean(row.qrCodeKey);
    return {
      id: row.id,
      name: row.name,
      hasQrCode,
      qrCodeUrl: row.qrCodeKey
        ? `/api/admin/settings/payment-methods/${row.id}/qr?v=${row.updatedAt.getTime()}`
        : qrs[0]?.qrCodeUrl ?? null,
      qrs,
      active: row.active,
      sortOrder: row.sortOrder,
    };
  });
}

/**
 * Returns active payment methods for public enrollment forms without exposing QR codes.
 */
export async function getActivePaymentMethods(): Promise<PaymentMethodPublicOption[]> {
  const db = await getDb();
  return db
    .select({
      id: paymentMethods.id,
      name: paymentMethods.name,
      sortOrder: paymentMethods.sortOrder,
    })
    .from(paymentMethods)
    .where(eq(paymentMethods.active, true))
    .orderBy(asc(paymentMethods.sortOrder), asc(paymentMethods.id));
}
