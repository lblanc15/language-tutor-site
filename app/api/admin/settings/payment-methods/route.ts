import { desc } from "drizzle-orm";
import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api/admin";
import { getDb } from "@/lib/db";
import { paymentMethods } from "@/lib/db/schema";
import {
  deletePaymentMethodQr,
  uploadPaymentMethodQr,
  validateQrCodeFile,
} from "@/lib/r2/payment-qr";
import { getPaymentMethods } from "@/lib/settings/payment-methods";

export async function GET() {
  const authError = await requireAdmin();
  if (authError) return authError;

  try {
    return NextResponse.json({ paymentMethods: await getPaymentMethods() });
  } catch (error) {
    console.error("Unable to load payment methods:", error);
    return NextResponse.json({ error: "Unable to load payment methods." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const authError = await requireAdmin();
  if (authError) return authError;

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "Invalid form submission." }, { status: 400 });
  }

  const rawName = formData.get("name");
  const name = typeof rawName === "string" ? rawName.trim() : "";
  if (!name || name.length > 100) {
    return NextResponse.json(
      { error: "Payment method name must be between 1 and 100 characters." },
      { status: 400 },
    );
  }

  const active = formData.get("active") !== "false";
  const rawQr = formData.get("qrCode");
  let uploadedKey: string | null = null;

  if (rawQr instanceof File && rawQr.size > 0) {
    const validation = validateQrCodeFile(rawQr);
    if (!validation.ok) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }
    try {
      uploadedKey = await uploadPaymentMethodQr(validation.file, validation.ext);
    } catch (error) {
      console.error("Unable to upload payment QR code:", error);
      return NextResponse.json({ error: "Unable to upload QR code image." }, { status: 500 });
    }
  }

  try {
    const db = await getDb();
    const [last] = await db
      .select({ sortOrder: paymentMethods.sortOrder })
      .from(paymentMethods)
      .orderBy(desc(paymentMethods.sortOrder))
      .limit(1);

    const now = new Date();
    await db.insert(paymentMethods).values({
      name,
      qrCodeKey: uploadedKey,
      active,
      sortOrder: (last?.sortOrder ?? -1) + 1,
      createdAt: now,
      updatedAt: now,
    });

    return NextResponse.json(
      { success: true, paymentMethods: await getPaymentMethods() },
      { status: 201 },
    );
  } catch (error) {
    await deletePaymentMethodQr(uploadedKey);
    const message = error instanceof Error ? error.message : "";
    if (message.includes("UNIQUE") || message.includes("unique")) {
      return NextResponse.json(
        { error: "A payment method with that name already exists." },
        { status: 409 },
      );
    }
    console.error("Unable to create payment method:", error);
    return NextResponse.json({ error: "Unable to save payment method." }, { status: 500 });
  }
}
