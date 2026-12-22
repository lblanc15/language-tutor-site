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
  paymentMethodQrs,
  paymentMethods,
} from "@/lib/db/schema";

const requestSchema = z.object({
  kind: z.enum(["down_payment", "installment"]),
  sequence: z.number().int().min(1).max(12),
  isPaid: z.boolean(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const parsed = await requireAdminJson(request, requestSchema, "Invalid payment stage update.");
  if (!parsed.success) return parsed.response;

  const { id } = await context.params;
  const parsedUuid = z.string().uuid().safeParse(id);
  if (!parsedUuid.success) {
    return NextResponse.json({ error: "Invalid enrollment ID." }, { status: 400 });
  }

  try {
    const { userId } = await auth();
    const db = await getDb();

    const [enrollment] = await db
      .select({
        id: enrollmentRequests.id,
        tuitionPlan: enrollmentRequests.tuitionPlan,
        tuitionRate: enrollmentRequests.tuitionRate,
        paymentMethod: enrollmentRequests.paymentMethod,
        status: enrollmentRequests.status,
        isFullyPaid: enrollmentRequests.isFullyPaid,
      })
      .from(enrollmentRequests)
      .where(eq(enrollmentRequests.uuid, parsedUuid.data))
      .limit(1);

    if (!enrollment) {
      return NextResponse.json({ error: "Enrollment request not found." }, { status: 404 });
    }

    const [plan] = await db
      .select({
        id: enrollmentTuitionPlans.id,
        numberOfPayments: enrollmentTuitionPlans.numberOfPayments,
        downPayment: enrollmentTuitionPlans.downPayment,
      })
      .from(enrollmentTuitionPlans)
      .where(eq(enrollmentTuitionPlans.name, enrollment.tuitionPlan))
      .limit(1);

    const totalPayments = plan?.numberOfPayments ?? 1;
    const isInstallment = totalPayments > 1;
    const { kind, sequence, isPaid } = parsed.data;
    const now = new Date();

    const expectedKeys = isInstallment
      ? [
          "down_payment-1",
          ...Array.from({ length: totalPayments }, (_, idx) => `installment-${idx + 1}`),
        ]
      : ["installment-1"];
    const targetKey = `${kind}-${sequence}`;
    const targetIndex = expectedKeys.indexOf(targetKey);
    if (targetIndex === -1) {
      return NextResponse.json({ error: "Invalid payment stage for this plan." }, { status: 400 });
    }

    const existingLinks = await db
      .select()
      .from(enrollmentPaymentLinks)
      .where(eq(enrollmentPaymentLinks.enrollmentRequestId, enrollment.id));
    const currentPaidKeys = new Set(
      existingLinks.filter((link) => link.isPaid).map((link) => `${link.kind}-${link.sequence}`),
    );

    if (isPaid) {
      const hasUnpaidPrevious = expectedKeys
        .slice(0, targetIndex)
        .some((prevKey) => !currentPaidKeys.has(prevKey));
      if (hasUnpaidPrevious) {
        return NextResponse.json(
          { error: "Please mark earlier payment stages as paid first." },
          { status: 400 },
        );
      }
    } else {
      const hasPaidNext = expectedKeys
        .slice(targetIndex + 1)
        .some((nextKey) => currentPaidKeys.has(nextKey));
      if (hasPaidNext) {
        return NextResponse.json(
          { error: "Please undo later paid stages before unmarking this stage." },
          { status: 400 },
        );
      }
    }

    const existingLink = existingLinks.find(
      (link) => link.kind === kind && link.sequence === sequence,
    );

    const nextPaidKeys = new Set(currentPaidKeys);
    if (isPaid) nextPaidKeys.add(targetKey);
    else nextPaidKeys.delete(targetKey);
    const allStagesPaid = expectedKeys.every((key) => nextPaidKeys.has(key));
    const confirmsSlot = isPaid && (kind === "down_payment" || allStagesPaid);

    const updateRequestStatement = db
      .update(enrollmentRequests)
      .set({
        isFullyPaid: allStagesPaid,
        paidVerifiedAt: allStagesPaid ? now : null,
        paidVerifiedBy: allStagesPaid ? (userId ?? null) : null,
        ...(confirmsSlot ? { slotStatus: "CONFIRMED" as const, waitlistedAt: null } : {}),
        ...(!isInstallment
          ? { status: allStagesPaid ? ("ENROLLED" as const) : ("NEW" as const) }
          : {}),
        updatedAt: now,
      })
      .where(eq(enrollmentRequests.id, enrollment.id));

    if (existingLink) {
      await db.batch([
        db
          .update(enrollmentPaymentLinks)
          .set({
            isPaid,
            paidAt: isPaid ? now : null,
          })
          .where(eq(enrollmentPaymentLinks.id, existingLink.id)),
        updateRequestStatement,
      ]);
    } else {
      let amount = 0;
      const [method] = await db
        .select({ id: paymentMethods.id })
        .from(paymentMethods)
        .where(eq(paymentMethods.name, enrollment.paymentMethod))
        .limit(1);

      if (method && plan) {
        const [qr] = await db
          .select({ amount: paymentMethodQrs.amount })
          .from(paymentMethodQrs)
          .where(
            and(
              eq(paymentMethodQrs.paymentMethodId, method.id),
              eq(paymentMethodQrs.tuitionPlanId, plan.id),
              eq(paymentMethodQrs.kind, kind),
              eq(paymentMethodQrs.sequence, sequence),
            ),
          )
          .limit(1);
        if (qr) amount = qr.amount;
      }

      if (amount === 0) {
        if (kind === "down_payment") {
          amount = plan?.downPayment ?? 0;
        } else if (totalPayments <= 1) {
          amount = enrollment.tuitionRate;
        } else {
          const remaining = Math.max(0, enrollment.tuitionRate - (plan?.downPayment ?? 0));
          amount = Math.floor(remaining / totalPayments);
        }
      }

      await db.batch([
        db.insert(enrollmentPaymentLinks).values({
          enrollmentRequestId: enrollment.id,
          referenceId: crypto.randomUUID(),
          kind,
          sequence,
          amount,
          isPaid,
          paidAt: isPaid ? now : null,
        }),
        updateRequestStatement,
      ]);
    }

    return NextResponse.json({
      success: true,
      isFullyPaid: allStagesPaid,
      isPaid,
    });
  } catch (error) {
    const causeMessage = error instanceof Error && error.cause instanceof Error ? error.cause.message : "";
    const fullMessage = `${error instanceof Error ? error.message : ""} ${causeMessage}`.toLowerCase();
    if (fullMessage.includes("unique")) {
      return NextResponse.json(
        { error: "This payment stage was just updated. Please refresh and try again." },
        { status: 409 },
      );
    }
    console.error("Unable to update payment stage status:", error);
    return NextResponse.json(
      { error: "Unable to update payment stage status." },
      { status: 500 },
    );
  }
}
