import { render } from "@react-email/render";
import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { EnrollmentPaymentEmail } from "@/app/email-templates/plunk";
import { requireAdminJson } from "@/lib/api/admin";
import { getDb } from "@/lib/db";
import {
  enrollmentBatches,
  enrollmentPaymentLinks,
  enrollmentRequests,
  enrollmentTuitionPlans,
  paymentMethodQrs,
  paymentMethods,
} from "@/lib/db/schema";
import { formatDeadlinePht } from "@/lib/enrollment/slots";
import { emailPort } from "@/lib/ports";
import { formatTuitionRate } from "@/lib/utils";

const requestSchema = z.object({
  kind: z.enum(["down_payment", "installment"]),
  sequence: z.number().int().min(1).max(12),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const parsed = await requireAdminJson(request, requestSchema, "Invalid payment stage.");
  if (!parsed.success) return parsed.response;

  const { id } = await context.params;
  const parsedUuid = z.string().uuid().safeParse(id);
  if (!parsedUuid.success) {
    return NextResponse.json({ error: "Invalid enrollment ID." }, { status: 400 });
  }

  try {
    const db = await getDb();
    const [enrollment] = await db
      .select({
        id: enrollmentRequests.id,
        fullName: enrollmentRequests.fullName,
        email: enrollmentRequests.email,
        schedule: enrollmentRequests.schedule,
        tuitionPlan: enrollmentRequests.tuitionPlan,
        tuitionRate: enrollmentRequests.tuitionRate,
        paymentMethod: enrollmentRequests.paymentMethod,
        isFullyPaid: enrollmentRequests.isFullyPaid,
        batchName: enrollmentBatches.name,
      })
      .from(enrollmentRequests)
      .leftJoin(enrollmentBatches, eq(enrollmentRequests.batchId, enrollmentBatches.id))
      .where(eq(enrollmentRequests.uuid, parsedUuid.data))
      .limit(1);

    if (!enrollment) {
      return NextResponse.json({ error: "Enrollment request not found." }, { status: 404 });
    }
    if (enrollment.isFullyPaid) {
      return NextResponse.json(
        { error: "Tuition is already marked as fully paid." },
        { status: 400 },
      );
    }

    const emailConfig = await emailPort.getConfig();
    if (!emailConfig.ok) {
      return NextResponse.json(
        { error: "Email delivery is not configured. Check your email provider settings." },
        { status: 503 },
      );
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

    const { kind, sequence } = parsed.data;
    const totalPayments = plan?.numberOfPayments ?? 1;
    const isInstallment = totalPayments > 1;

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

    const allLinks = await db
      .select()
      .from(enrollmentPaymentLinks)
      .where(eq(enrollmentPaymentLinks.enrollmentRequestId, enrollment.id));
    const paidKeys = new Set(
      allLinks.filter((item) => item.isPaid).map((item) => `${item.kind}-${item.sequence}`),
    );
    const hasUnpaidPrevious = expectedKeys
      .slice(0, targetIndex)
      .some((prevKey) => !paidKeys.has(prevKey));
    if (hasUnpaidPrevious) {
      return NextResponse.json(
        { error: "Please mark earlier payment stages as paid before sending this stage." },
        { status: 400 },
      );
    }

    const existingLink = allLinks.find(
      (item) => item.kind === kind && item.sequence === sequence,
    );

    if (existingLink?.isPaid) {
      return NextResponse.json(
        { error: "This payment stage is already marked as paid." },
        { status: 400 },
      );
    }

    let link = existingLink;
    if (!link) {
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
        if (qr) {
          amount = qr.amount;
        }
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

      try {
        const [inserted] = await db
          .insert(enrollmentPaymentLinks)
          .values({
            enrollmentRequestId: enrollment.id,
            referenceId: crypto.randomUUID(),
            kind,
            sequence,
            amount,
            emailSentAt: null,
          })
          .returning();
        link = inserted;
      } catch (insertError) {
        const causeMessage = insertError instanceof Error && insertError.cause instanceof Error
          ? insertError.cause.message
          : "";
        const fullMessage = `${insertError instanceof Error ? insertError.message : ""} ${causeMessage}`.toLowerCase();
        if (!fullMessage.includes("unique")) {
          throw insertError;
        }
        const [concurrentLink] = await db
          .select()
          .from(enrollmentPaymentLinks)
          .where(
            and(
              eq(enrollmentPaymentLinks.enrollmentRequestId, enrollment.id),
              eq(enrollmentPaymentLinks.kind, kind),
              eq(enrollmentPaymentLinks.sequence, sequence),
            ),
          )
          .limit(1);
        if (!concurrentLink) throw insertError;
        if (concurrentLink.isPaid) {
          return NextResponse.json(
            { error: "This payment stage is already marked as paid." },
            { status: 400 },
          );
        }
        link = concurrentLink;
      }
    }

    const paymentStageLabel = kind === "down_payment"
      ? "Down Payment"
      : totalPayments <= 1
        ? "Full Payment"
        : `Payment ${sequence} of ${totalPayments}`;

    const firstName = enrollment.fullName.trim().split(/\s+/)[0] || "Student";
    const paymentUrl = new URL(`/enrollment/pay/${link.referenceId}`, request.url).toString();
    const paymentEmailHtml = await render(
      EnrollmentPaymentEmail({
        firstName,
        referenceId: link.referenceId,
        batchName: enrollment.batchName ?? "Spanish Cohort",
        schedule: enrollment.schedule,
        tuitionPlan: enrollment.tuitionPlan,
        tuitionRateFormatted: formatTuitionRate(link.amount),
        paymentMethod: enrollment.paymentMethod,
        paymentUrl,
        paymentStageLabel,
        paymentDeadlineText: link.expiresAt ? formatDeadlinePht(link.expiresAt) : undefined,
      }),
    );

    const sent = await emailPort.send({
      to: enrollment.email,
      subject: `Complete Your ${paymentStageLabel} (${enrollment.batchName ?? enrollment.tuitionPlan}) | Academia de Español Rico`,
      body: paymentEmailHtml,
      reply: emailConfig.adminEmail,
    });

    if (!sent) {
      return NextResponse.json(
        { error: "Unable to send the payment email right now." },
        { status: 502 },
      );
    }

    const now = new Date();
    await db
      .update(enrollmentPaymentLinks)
      .set({ emailSentAt: now })
      .where(eq(enrollmentPaymentLinks.id, link.id));

    return NextResponse.json({
      success: true,
      link: {
        id: link.id,
        referenceId: link.referenceId,
        kind: link.kind,
        sequence: link.sequence,
        amount: link.amount,
        emailSentAt: now.toISOString(),
        isPaid: link.isPaid,
      },
    });
  } catch (error) {
    console.error("Unable to send payment stage email:", error);
    return NextResponse.json(
      { error: "Unable to send payment email." },
      { status: 500 },
    );
  }
}
