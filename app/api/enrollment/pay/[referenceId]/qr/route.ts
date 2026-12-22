import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";
import {
  enrollmentPaymentLinks,
  enrollmentRequests,
  enrollmentTuitionPlans,
  paymentMethodQrs,
  paymentMethods,
} from "@/lib/db/schema";
import {
  getExpectedPaymentStageKeys,
  hasUnpaidPreviousStage,
} from "@/lib/enrollment/payment-links";
import { expireOverduePaymentLinks, isPaymentLinkExpired } from "@/lib/enrollment/slots";
import { storagePort } from "@/lib/ports";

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

  const url = new URL(request.url);
  const rawQrId = url.searchParams.get("qrId");
  const qrId = rawQrId ? Number(rawQrId) : null;

  try {
    const db = await getDb();

    const [paymentLink] = await db
      .select()
      .from(enrollmentPaymentLinks)
      .where(eq(enrollmentPaymentLinks.referenceId, parsedUuid.data))
      .limit(1);

    const [enrollment] = paymentLink
      ? await db
          .select({
            isFullyPaid: enrollmentRequests.isFullyPaid,
            slotStatus: enrollmentRequests.slotStatus,
            paymentMethod: enrollmentRequests.paymentMethod,
            tuitionPlan: enrollmentRequests.tuitionPlan,
          })
          .from(enrollmentRequests)
          .where(eq(enrollmentRequests.id, paymentLink.enrollmentRequestId))
          .limit(1)
      : await db
          .select({
            isFullyPaid: enrollmentRequests.isFullyPaid,
            slotStatus: enrollmentRequests.slotStatus,
            paymentMethod: enrollmentRequests.paymentMethod,
            tuitionPlan: enrollmentRequests.tuitionPlan,
          })
          .from(enrollmentRequests)
          .where(eq(enrollmentRequests.uuid, parsedUuid.data))
          .limit(1);

    if (!enrollment || enrollment.isFullyPaid || paymentLink?.isPaid) {
      return NextResponse.json({ error: "Not found." }, { status: 404 });
    }

    if (
      enrollment.slotStatus === "EXPIRED"
      || enrollment.slotStatus === "RELEASED"
      || (paymentLink && isPaymentLinkExpired(paymentLink))
    ) {
      if (paymentLink && !paymentLink.expiredAt) {
        try {
          await expireOverduePaymentLinks(db, request.url);
        } catch (expiryError) {
          console.error("Lazy expiry check failed during QR fetch:", expiryError);
        }
      }
      return NextResponse.json({ error: "Payment window has expired." }, { status: 410 });
    }

    const [method] = await db
      .select({
        id: paymentMethods.id,
        qrCodeKey: paymentMethods.qrCodeKey,
      })
      .from(paymentMethods)
      .where(eq(paymentMethods.name, enrollment.paymentMethod))
      .limit(1);

    if (!method) {
      return NextResponse.json({ error: "Not found." }, { status: 404 });
    }

    let qrCodeKey: string | null = null;
    if (paymentLink) {
      const [plan, allLinks] = await Promise.all([
        db
          .select({
            id: enrollmentTuitionPlans.id,
            numberOfPayments: enrollmentTuitionPlans.numberOfPayments,
          })
          .from(enrollmentTuitionPlans)
          .where(eq(enrollmentTuitionPlans.name, enrollment.tuitionPlan))
          .limit(1),
        db
          .select({
            kind: enrollmentPaymentLinks.kind,
            sequence: enrollmentPaymentLinks.sequence,
            isPaid: enrollmentPaymentLinks.isPaid,
          })
          .from(enrollmentPaymentLinks)
          .where(eq(enrollmentPaymentLinks.enrollmentRequestId, paymentLink.enrollmentRequestId)),
      ]);

      const expectedKeys = getExpectedPaymentStageKeys(plan[0]?.numberOfPayments ?? 1);
      if (hasUnpaidPreviousStage(expectedKeys, allLinks, paymentLink.kind, paymentLink.sequence)) {
        return NextResponse.json({ error: "Not found." }, { status: 404 });
      }

      if (plan[0]) {
        const [qr] = await db
          .select({ qrCodeKey: paymentMethodQrs.qrCodeKey })
          .from(paymentMethodQrs)
          .where(
            and(
              eq(paymentMethodQrs.paymentMethodId, method.id),
              eq(paymentMethodQrs.tuitionPlanId, plan[0].id),
              eq(paymentMethodQrs.kind, paymentLink.kind),
              eq(paymentMethodQrs.sequence, paymentLink.sequence),
            ),
          )
          .limit(1);
        qrCodeKey = qr?.qrCodeKey ?? null;
      }
      if (!qrCodeKey && method.qrCodeKey) {
        qrCodeKey = method.qrCodeKey;
      }
    } else if (qrId && Number.isInteger(qrId) && qrId > 0) {
      const [qr] = await db
        .select({
          qrCodeKey: paymentMethodQrs.qrCodeKey,
          kind: paymentMethodQrs.kind,
          tuitionPlanId: paymentMethodQrs.tuitionPlanId,
        })
        .from(paymentMethodQrs)
        .where(
          and(
            eq(paymentMethodQrs.id, qrId),
            eq(paymentMethodQrs.paymentMethodId, method.id),
          ),
        )
        .limit(1);

      if (qr) {
        const [plan] = await db
          .select({ id: enrollmentTuitionPlans.id })
          .from(enrollmentTuitionPlans)
          .where(eq(enrollmentTuitionPlans.name, enrollment.tuitionPlan))
          .limit(1);
        if (plan && plan.id === qr.tuitionPlanId) {
          qrCodeKey = qr.qrCodeKey;
        }
      }
    } else {
      qrCodeKey = method.qrCodeKey;
    }

    if (!qrCodeKey) {
      return NextResponse.json({ error: "Not found." }, { status: 404 });
    }

    const object = await storagePort.get(qrCodeKey);
    if (!object) {
      return NextResponse.json({ error: "Not found." }, { status: 404 });
    }

    const contentType = object.contentType ?? "application/octet-stream";
    const isDownload = url.searchParams.get("download") === "1";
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
