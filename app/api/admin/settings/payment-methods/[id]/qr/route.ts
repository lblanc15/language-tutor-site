import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api/admin";
import { getDb } from "@/lib/db";
import { paymentMethodQrs, paymentMethods } from "@/lib/db/schema";
import { getBucket } from "@/lib/r2";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const authError = await requireAdmin();
  if (authError) return authError;

  const { id: rawId } = await context.params;
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json({ error: "Invalid payment method ID." }, { status: 400 });
  }

  const rawQrId = new URL(request.url).searchParams.get("qrId");
  const qrId = rawQrId ? Number(rawQrId) : null;

  try {
    const db = await getDb();
    let qrCodeKey: string | null = null;

    if (qrId && Number.isInteger(qrId) && qrId > 0) {
      const [qr] = await db
        .select({ qrCodeKey: paymentMethodQrs.qrCodeKey })
        .from(paymentMethodQrs)
        .where(
          and(
            eq(paymentMethodQrs.id, qrId),
            eq(paymentMethodQrs.paymentMethodId, id),
          ),
        )
        .limit(1);
      qrCodeKey = qr?.qrCodeKey ?? null;
    } else {
      const [method] = await db
        .select({ qrCodeKey: paymentMethods.qrCodeKey })
        .from(paymentMethods)
        .where(eq(paymentMethods.id, id))
        .limit(1);
      qrCodeKey = method?.qrCodeKey ?? null;
    }

    if (!qrCodeKey) {
      return NextResponse.json({ error: "QR code not found." }, { status: 404 });
    }

    const bucket = await getBucket();
    const object = await bucket.get(qrCodeKey);
    if (!object) {
      return NextResponse.json({ error: "QR code file not found." }, { status: 404 });
    }

    return new Response(object.body, {
      headers: {
        "Content-Type": object.httpMetadata?.contentType ?? "application/octet-stream",
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    console.error("Unable to load payment method QR code:", error);
    return NextResponse.json({ error: "Unable to load QR code." }, { status: 500 });
  }
}
