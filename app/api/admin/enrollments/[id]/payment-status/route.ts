import { auth } from "@clerk/nextjs/server";
import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminJson } from "@/lib/api/admin";
import { getDb } from "@/lib/db";
import {
  enrollmentPaymentLinks,
  enrollmentRequests,
  enrollmentTuitionPlans,
} from "@/lib/db/schema";

const requestSchema = z.object({
  isFullyPaid: z.boolean(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const parsed = await requireAdminJson(request, requestSchema, "Invalid payment status payload.");
  if (!parsed.success) return parsed.response;

  const { id } = await context.params;
  const parsedUuid = z.string().uuid().safeParse(id);
  if (!parsedUuid.success) {
    return NextResponse.json({ error: "Invalid enrollment ID." }, { status: 400 });
  }

  try {
    const { userId } = await auth();
    const db = await getDb();
    const [existing] = await db
      .select({
        id: enrollmentRequests.id,
        tuitionPlan: enrollmentRequests.tuitionPlan,
      })
      .from(enrollmentRequests)
      .where(eq(enrollmentRequests.uuid, parsedUuid.data))
      .limit(1);

    if (!existing) {
      return NextResponse.json({ error: "Enrollment request not found." }, { status: 404 });
    }

    const [plan] = await db
      .select({ numberOfPayments: enrollmentTuitionPlans.numberOfPayments })
      .from(enrollmentTuitionPlans)
      .where(eq(enrollmentTuitionPlans.name, existing.tuitionPlan))
      .limit(1);

    const isInstallmentPlan = (plan?.numberOfPayments ?? 1) > 1;
    const now = new Date();
    const updateRequestStatement = db
      .update(enrollmentRequests)
      .set({
        isFullyPaid: parsed.data.isFullyPaid,
        paidVerifiedAt: parsed.data.isFullyPaid ? now : null,
        paidVerifiedBy: parsed.data.isFullyPaid ? (userId ?? null) : null,
        ...(parsed.data.isFullyPaid ? { slotStatus: "CONFIRMED" as const, waitlistedAt: null } : {}),
        ...(!isInstallmentPlan
          ? { status: parsed.data.isFullyPaid ? ("ENROLLED" as const) : ("NEW" as const) }
          : {}),
        updatedAt: now,
      })
      .where(eq(enrollmentRequests.id, existing.id));

    if (parsed.data.isFullyPaid) {
      await db.batch([
        updateRequestStatement,
        db
          .update(enrollmentPaymentLinks)
          .set({
            isPaid: true,
            paidAt: now,
          })
          .where(eq(enrollmentPaymentLinks.enrollmentRequestId, existing.id)),
      ]);
    } else {
      let lastSequence = plan?.numberOfPayments ?? 0;
      if (lastSequence < 1) {
        const installmentLinks = await db
          .select({ sequence: enrollmentPaymentLinks.sequence })
          .from(enrollmentPaymentLinks)
          .where(
            and(
              eq(enrollmentPaymentLinks.enrollmentRequestId, existing.id),
              eq(enrollmentPaymentLinks.kind, "installment"),
            ),
          );
        lastSequence = installmentLinks.reduce(
          (max, link) => Math.max(max, link.sequence),
          1,
        );
      }

      await db.batch([
        updateRequestStatement,
        db
          .update(enrollmentPaymentLinks)
          .set({
            isPaid: false,
            paidAt: null,
          })
          .where(
            and(
              eq(enrollmentPaymentLinks.enrollmentRequestId, existing.id),
              eq(enrollmentPaymentLinks.kind, "installment"),
              eq(enrollmentPaymentLinks.sequence, lastSequence),
            ),
          ),
      ]);
    }

    return NextResponse.json({
      success: true,
      isFullyPaid: parsed.data.isFullyPaid,
      paidVerifiedAt: parsed.data.isFullyPaid ? now.toISOString() : null,
    });
  } catch (error) {
    console.error("Unable to update enrollment payment status:", error);
    return NextResponse.json(
      { error: "Unable to update payment status." },
      { status: 500 },
    );
  }
}
