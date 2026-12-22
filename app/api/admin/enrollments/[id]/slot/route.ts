import { render } from "@react-email/render";
import { and, eq, sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { EnrollmentAcknowledgmentEmail } from "@/app/email-templates/plunk";
import { requireAdminJson } from "@/lib/api/admin";
import { getDb } from "@/lib/db";
import {
  enrollmentBatches,
  enrollmentPaymentLinks,
  enrollmentRequests,
  enrollmentSchedules,
  enrollmentTuitionPlans,
} from "@/lib/db/schema";
import {
  computeInstallmentAmounts,
  parseInstallmentDueSessions,
} from "@/lib/enrollment/payment-links";
import {
  computeExpiresAt,
  formatDeadlinePht,
  getPaymentWindowMinutes,
  sendSlotReleasedAdminEmail,
} from "@/lib/enrollment/slots";
import { emailPort } from "@/lib/ports";
import { formatEnrollmentStartDate } from "@/lib/settings/enrollment-days";
import { formatTuitionRate } from "@/lib/utils";

const requestSchema = z.object({
  action: z.enum(["promote", "reissue", "release", "waitlist"]),
  overrideCapacity: z.boolean().optional(),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const parsed = await requireAdminJson(request, requestSchema, "Invalid slot action.");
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
        uuid: enrollmentRequests.uuid,
        fullName: enrollmentRequests.fullName,
        email: enrollmentRequests.email,
        schedule: enrollmentRequests.schedule,
        scheduleId: enrollmentRequests.scheduleId,
        batchId: enrollmentRequests.batchId,
        tuitionPlan: enrollmentRequests.tuitionPlan,
        tuitionRate: enrollmentRequests.tuitionRate,
        paymentMethod: enrollmentRequests.paymentMethod,
        slotStatus: enrollmentRequests.slotStatus,
        isFullyPaid: enrollmentRequests.isFullyPaid,
        batchName: enrollmentBatches.name,
        batchStartDate: enrollmentBatches.startDate,
      })
      .from(enrollmentRequests)
      .leftJoin(enrollmentBatches, eq(enrollmentRequests.batchId, enrollmentBatches.id))
      .where(eq(enrollmentRequests.uuid, parsedUuid.data))
      .limit(1);

    if (!enrollment) {
      return NextResponse.json({ error: "Enrollment request not found." }, { status: 404 });
    }

    const now = new Date();
    const { action, overrideCapacity } = parsed.data;

    if (action === "release") {
      if (enrollment.isFullyPaid) {
        return NextResponse.json(
          { error: "Cannot release a slot for a fully paid enrollment." },
          { status: 400 },
        );
      }
      if (enrollment.slotStatus !== "HELD" && enrollment.slotStatus !== "CONFIRMED") {
        return NextResponse.json(
          { error: "Only held or confirmed slots can be released." },
          { status: 400 },
        );
      }

      await db.batch([
        db
          .update(enrollmentRequests)
          .set({ slotStatus: "RELEASED", updatedAt: now })
          .where(eq(enrollmentRequests.id, enrollment.id)),
        db
          .update(enrollmentPaymentLinks)
          .set({ expiredAt: now })
          .where(
            and(
              eq(enrollmentPaymentLinks.enrollmentRequestId, enrollment.id),
              eq(enrollmentPaymentLinks.isPaid, false),
            ),
          ),
      ]);

      if (enrollment.batchId && enrollment.scheduleId) {
        try {
          await sendSlotReleasedAdminEmail({
            db,
            baseUrl: request.url,
            batchId: enrollment.batchId,
            batchName: enrollment.batchName ?? "Active Batch",
            scheduleId: enrollment.scheduleId,
            releasedStudentName: enrollment.fullName,
            releasedStudentUuid: enrollment.uuid,
          });
        } catch (emailError) {
          console.error("Unable to send slot released admin email:", emailError);
        }
      }

      return NextResponse.json({ success: true, slotStatus: "RELEASED" });
    }

    if (action === "waitlist") {
      if (enrollment.isFullyPaid || enrollment.slotStatus === "CONFIRMED") {
        return NextResponse.json(
          { error: "Cannot move a confirmed or paid enrollment to the waitlist." },
          { status: 400 },
        );
      }
      if (enrollment.slotStatus === "WAITLISTED") {
        return NextResponse.json({ success: true, slotStatus: "WAITLISTED" });
      }

      await db.batch([
        db
          .update(enrollmentRequests)
          .set({ slotStatus: "WAITLISTED", waitlistedAt: now, updatedAt: now })
          .where(eq(enrollmentRequests.id, enrollment.id)),
        db
          .update(enrollmentPaymentLinks)
          .set({ expiredAt: now })
          .where(
            and(
              eq(enrollmentPaymentLinks.enrollmentRequestId, enrollment.id),
              eq(enrollmentPaymentLinks.isPaid, false),
            ),
          ),
      ]);

      return NextResponse.json({ success: true, slotStatus: "WAITLISTED" });
    }

    // promote or reissue
    if (action === "promote" && enrollment.slotStatus !== "WAITLISTED") {
      return NextResponse.json(
        { error: "Only waitlisted enrollments can be promoted." },
        { status: 400 },
      );
    }
    if (action === "reissue" && enrollment.slotStatus !== "EXPIRED" && enrollment.slotStatus !== "RELEASED") {
      return NextResponse.json(
        { error: "Only expired or released enrollments can be reissued." },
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

    if (!overrideCapacity && enrollment.batchId && enrollment.scheduleId) {
      const [scheduleRow] = await db
        .select({ maxSlots: enrollmentSchedules.maxSlots })
        .from(enrollmentSchedules)
        .where(eq(enrollmentSchedules.id, enrollment.scheduleId))
        .limit(1);

      if (scheduleRow) {
        const [countRow] = await db
          .select({ total: sql<number>`count(*)` })
          .from(enrollmentRequests)
          .where(
            and(
              eq(enrollmentRequests.batchId, enrollment.batchId),
              eq(enrollmentRequests.scheduleId, enrollment.scheduleId),
              sql`${enrollmentRequests.slotStatus} IN ('HELD', 'CONFIRMED')`,
            ),
          );
        const occupied = Number(countRow?.total ?? 0);
        if (occupied >= scheduleRow.maxSlots) {
          return NextResponse.json(
            {
              error: `This schedule is currently at capacity (${occupied}/${scheduleRow.maxSlots}). Free a slot or confirm override to proceed.`,
              code: "CAPACITY_FULL",
            },
            { status: 409 },
          );
        }
      }
    }

    const [claimed] = await db
      .update(enrollmentRequests)
      .set({ slotStatus: "HELD", waitlistedAt: null, updatedAt: now })
      .where(
        and(
          eq(enrollmentRequests.id, enrollment.id),
          eq(enrollmentRequests.slotStatus, enrollment.slotStatus),
        ),
      )
      .returning({ id: enrollmentRequests.id });

    if (!claimed) {
      return NextResponse.json(
        { error: "This enrollment's slot status changed. Refresh and try again." },
        { status: 409 },
      );
    }

    const [planRow] = await db
      .select({
        numberOfPayments: enrollmentTuitionPlans.numberOfPayments,
        downPayment: enrollmentTuitionPlans.downPayment,
        installmentDueSessions: enrollmentTuitionPlans.installmentDueSessions,
      })
      .from(enrollmentTuitionPlans)
      .where(eq(enrollmentTuitionPlans.name, enrollment.tuitionPlan))
      .limit(1);

    const totalPayments = planRow?.numberOfPayments ?? 1;
    const isInstallment = totalPayments > 1;
    const initialKind = isInstallment ? "down_payment" : "installment";
    const downPaymentAmount = planRow?.downPayment ?? 0;
    const initialAmount = isInstallment ? downPaymentAmount : enrollment.tuitionRate;

    const paymentWindowMinutes = await getPaymentWindowMinutes(db);
    const expiresAt = computeExpiresAt(now, paymentWindowMinutes);
    const referenceId = crypto.randomUUID();

    // Mark any prior unpaid initial links expired so only the new reference is usable.
    await db
      .update(enrollmentPaymentLinks)
      .set({ expiredAt: now })
      .where(
        and(
          eq(enrollmentPaymentLinks.enrollmentRequestId, enrollment.id),
          eq(enrollmentPaymentLinks.isPaid, false),
        ),
      );

    const [insertedLink] = await db
      .insert(enrollmentPaymentLinks)
      .values({
        enrollmentRequestId: enrollment.id,
        referenceId,
        kind: initialKind,
        sequence: 1,
        amount: initialAmount,
        emailSentAt: null,
        expiresAt,
      })
      .returning({ id: enrollmentPaymentLinks.id });

    const firstName = enrollment.fullName.trim().split(/\s+/)[0] || "Student";
    const paymentUrl = new URL(`/enrollment/pay/${referenceId}`, request.url).toString();
    const dueSessions = parseInstallmentDueSessions(planRow?.installmentDueSessions, totalPayments);
    const installmentAmounts = isInstallment
      ? computeInstallmentAmounts(enrollment.tuitionRate, downPaymentAmount, totalPayments)
      : [];
    const installmentSchedule = isInstallment
      ? installmentAmounts.map((amount, idx) => ({
          label: `Payment ${idx + 1} of ${totalPayments}`,
          amountFormatted: formatTuitionRate(amount),
          dueSession: dueSessions[idx] ?? null,
        }))
      : undefined;

    const emailHtml = await render(
      EnrollmentAcknowledgmentEmail({
        firstName,
        fullName: enrollment.fullName.trim(),
        batchName: enrollment.batchName ?? "Spanish Cohort",
        schedule: enrollment.schedule,
        batchStartDate: enrollment.batchStartDate
          ? formatEnrollmentStartDate(enrollment.batchStartDate)
          : undefined,
        tuitionPlan: enrollment.tuitionPlan,
        paymentMethod: enrollment.paymentMethod,
        totalRateFormatted: formatTuitionRate(enrollment.tuitionRate),
        tuitionRateFormatted: formatTuitionRate(initialAmount),
        downPaymentFormatted: isInstallment ? formatTuitionRate(downPaymentAmount) : undefined,
        installmentSchedule,
        paymentUrl,
        paymentDeadlineText: formatDeadlinePht(expiresAt),
      }),
    );

    const sent = await emailPort.send({
      to: enrollment.email,
      subject: action === "promote"
        ? "A Slot Opened For You — Complete Your Payment | Academia de Español Rico"
        : "Updated Payment Link | Academia de Español Rico",
      body: emailHtml,
      reply: emailConfig.adminEmail,
    });

    if (!sent) {
      return NextResponse.json(
        {
          error: "Slot updated, but the payment email could not be sent. You can resend it from the Payments card.",
          slotStatus: "HELD",
        },
        { status: 502 },
      );
    }

    await db
      .update(enrollmentPaymentLinks)
      .set({ emailSentAt: new Date() })
      .where(eq(enrollmentPaymentLinks.id, insertedLink.id));

    return NextResponse.json({
      success: true,
      slotStatus: "HELD",
      referenceId,
      expiresAt: expiresAt.toISOString(),
    });
  } catch (error) {
    console.error("Unable to update enrollment slot:", error);
    return NextResponse.json(
      { error: "Unable to update enrollment slot." },
      { status: 500 },
    );
  }
}
