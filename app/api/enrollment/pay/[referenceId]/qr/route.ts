import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { enrollmentRequests, paymentMethods } from "@/lib/db/schema";
import { getBucket } from "@/lib/r2";

const MIME_EXTENSIONS: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
};

export async function GET(
  request: Request,
  context: { params: Promise<{ referenceId: string }> },
) {
  const { referenceId } = await context.params;
  const parsedUuid = z.string().uuid().safeParse(referenceId);
  if (!parsedUuid.success) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }

  try {
    const db = await getDb();
    const [enrollment] = await db
      .select({
        isFullyPaid: enrollmentRequests.isFullyPaid,
        paymentMethod: enrollmentRequests.paymentMethod,
      })
      .from(enrollmentRequests)
      .where(eq(enrollmentRequests.uuid, parsedUuid.data))
      .limit(1);

    if (!enrollment || enrollment.isFullyPaid) {
      return NextResponse.json({ error: "Not found." }, { status: 404 });
    }

    const [method] = await db
      .select({ qrCodeKey: paymentMethods.qrCodeKey })
      .from(paymentMethods)
      .where(eq(paymentMethods.name, enrollment.paymentMethod))
      .limit(1);

    if (!method?.qrCodeKey) {
      return NextResponse.json({ error: "Not found." }, { status: 404 });
    }

    const bucket = await getBucket();
    const object = await bucket.get(method.qrCodeKey);
    if (!object) {
      return NextResponse.json({ error: "Not found." }, { status: 404 });
    }

    const contentType = object.httpMetadata?.contentType ?? "application/octet-stream";
    const isDownload = new URL(request.url).searchParams.get("download") === "1";
    const ext = MIME_EXTENSIONS[contentType] ?? "png";
    const safeMethod = enrollment.paymentMethod
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "payment";

    const headers: Record<string, string> = {
      "Content-Type": contentType,
      "Cache-Control": "private, no-store",
    };
    if (isDownload) {
      headers["Content-Disposition"] = `attachment; filename="${safeMethod}-qr.${ext}"`;
    }

    return new Response(object.body, { headers });
  } catch (error) {
    console.error("Unable to serve gated payment QR code:", error);
    return NextResponse.json({ error: "Unable to load QR code." }, { status: 500 });
  }
}
