import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api/admin";
import { getDb } from "@/lib/db";
import { paymentMethodQrs, paymentMethods } from "@/lib/db/schema";
import { deletePaymentMethodQr, syncPaymentMethodQrSlots } from "@/lib/r2/payment-qr";
import { getPaymentMethods } from "@/lib/settings/payment-methods";

function parseId(raw: string): number | null {
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 ? id : null;
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const authError = await requireAdmin();
  if (authError) return authError;

  const { id: rawId } = await context.params;
  const id = parseId(rawId);
  if (!id) {
    return NextResponse.json({ error: "Invalid payment method ID." }, { status: 400 });
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "Invalid form submission." }, { status: 400 });
  }

  const db = await getDb();
  const [existing] = await db
    .select()
    .from(paymentMethods)
    .where(eq(paymentMethods.id, id))
    .limit(1);

  if (!existing) {
    return NextResponse.json({ error: "Payment method not found." }, { status: 404 });
  }

  const rawName = formData.get("name");
  const nextName = typeof rawName === "string" ? rawName.trim() : existing.name;
  if (!nextName || nextName.length > 100) {
    return NextResponse.json(
      { error: "Payment method name must be between 1 and 100 characters." },
      { status: 400 },
    );
  }

  const rawActive = formData.get("active");
  const nextActive = typeof rawActive === "string" ? rawActive !== "false" : existing.active;

  try {
    const syncResult = await syncPaymentMethodQrSlots({
      db,
      paymentMethodId: id,
      formData,
      preStatements: [
        db
          .update(paymentMethods)
          .set({
            name: nextName,
            active: nextActive,
            updatedAt: new Date(),
          })
          .where(eq(paymentMethods.id, id)),
      ],
    });
    if (!syncResult.ok) {
      return NextResponse.json({ error: syncResult.error }, { status: syncResult.status });
    }

    return NextResponse.json({
      success: true,
      paymentMethods: await getPaymentMethods(),
    });
  } catch (error) {
    const causeMessage = error instanceof Error && error.cause instanceof Error ? error.cause.message : "";
    const fullMessage = `${error instanceof Error ? error.message : ""} ${causeMessage}`.toLowerCase();
    if (fullMessage.includes("unique")) {
      return NextResponse.json(
        { error: "A payment method with that name already exists." },
        { status: 409 },
      );
    }
    console.error("Unable to update payment method:", error);
    return NextResponse.json({ error: "Unable to update payment method." }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const authError = await requireAdmin();
  if (authError) return authError;

  const { id: rawId } = await context.params;
  const id = parseId(rawId);
  if (!id) {
    return NextResponse.json({ error: "Invalid payment method ID." }, { status: 400 });
  }

  try {
    const db = await getDb();
    const [existing] = await db
      .select()
      .from(paymentMethods)
      .where(eq(paymentMethods.id, id))
      .limit(1);

    if (!existing) {
      return NextResponse.json({ error: "Payment method not found." }, { status: 404 });
    }

    const qrRows = await db
      .select({ qrCodeKey: paymentMethodQrs.qrCodeKey })
      .from(paymentMethodQrs)
      .where(eq(paymentMethodQrs.paymentMethodId, id));

    await db.delete(paymentMethods).where(eq(paymentMethods.id, id));
    await Promise.all([
      deletePaymentMethodQr(existing.qrCodeKey),
      ...qrRows.map((row) => deletePaymentMethodQr(row.qrCodeKey)),
    ]);

    return NextResponse.json({
      success: true,
      paymentMethods: await getPaymentMethods(),
    });
  } catch (error) {
    console.error("Unable to delete payment method:", error);
    return NextResponse.json({ error: "Unable to delete payment method." }, { status: 500 });
  }
}
