import "server-only";

import { asc, eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { paymentMethods } from "@/lib/db/schema";

export type PaymentMethodAdminSetting = {
  id: number;
  name: string;
  hasQrCode: boolean;
  qrCodeUrl: string | null;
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
  const rows = await db
    .select()
    .from(paymentMethods)
    .orderBy(asc(paymentMethods.sortOrder), asc(paymentMethods.id));

  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    hasQrCode: Boolean(row.qrCodeKey),
    qrCodeUrl: row.qrCodeKey
      ? `/api/admin/settings/payment-methods/${row.id}/qr?v=${row.updatedAt.getTime()}`
      : null,
    active: row.active,
    sortOrder: row.sortOrder,
  }));
}

/**
 * Returns active payment methods for public enrollment forms without exposing QR codes.
 */
export async function getActivePaymentMethods(): Promise<PaymentMethodPublicOption[]> {
  const db = await getDb();
  const rows = await db
    .select({
      id: paymentMethods.id,
      name: paymentMethods.name,
      sortOrder: paymentMethods.sortOrder,
    })
    .from(paymentMethods)
    .where(eq(paymentMethods.active, true))
    .orderBy(asc(paymentMethods.sortOrder), asc(paymentMethods.id));

  return rows;
}
