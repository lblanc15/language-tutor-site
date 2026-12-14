import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api/admin";
import { getDb } from "@/lib/db";
import { paymentMethods } from "@/lib/db/schema";
import { getBucket } from "@/lib/r2";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const authError = await requireAdmin();
  if (authError) return authError;

  const { id: rawId } = await context.params;
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json({ error: "Invalid payment method ID." }, { status: 400 });
  }

  try {
    const db = await getDb();
    const [method] = await db
      .select({ qrCodeKey: paymentMethods.qrCodeKey })
      .from(paymentMethods)
      .where(eq(paymentMethods.id, id))
      .limit(1);

    if (!method?.qrCodeKey) {
      return NextResponse.json({ error: "QR code not found." }, { status: 404 });
    }

    const bucket = await getBucket();
    const object = await bucket.get(method.qrCodeKey);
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
