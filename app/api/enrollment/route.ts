import { getCloudflareContext } from "@opennextjs/cloudflare";
import { render } from "@react-email/render";
import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { EnrollmentAcknowledgmentEmail } from "@/app/email-templates/plunk";
import { EnrollmentWaitlistEmail } from "@/app/email-templates/slot-emails";
import { parseJsonBody } from "@/lib/api/admin";
import { getDb } from "@/lib/db";
import {
  enrollmentPaymentLinks,
  enrollmentTuitionPlans,
} from "@/lib/db/schema";
import { emailPort } from "@/lib/ports";
import { computeInstallmentAmounts, parseInstallmentDueSessions } from "@/lib/enrollment/payment-links";
import {
  computeExpiresAt,
  expireOverduePaymentLinks,
  formatDeadlinePht,
  getPaymentWindowMinutes,
  insertEnrollmentWithSlot,
} from "@/lib/enrollment/slots";
import { enrollmentSubmissionSchema } from "@/lib/enrollment-request/schema";
import { getActiveEnrollmentSettings } from "@/lib/settings/enrollment";
import { formatEnrollmentScheduleLabel, formatEnrollmentStartDate } from "@/lib/settings/enrollment-days";
import { requireTurnstileVerification } from "@/lib/turnstile";
import { formatTuitionRate } from "@/lib/utils";

function nullableText(value: string) {
  return value.trim() || null;
}

export async function POST(request: Request) {
  const parsed = await parseJsonBody(
    request,
    enrollmentSubmissionSchema,
    "Please review the submitted enrollment details.",
  );
  if (!parsed.success) return parsed.response;

  const turnstileError = await requireTurnstileVerification(
    request,
    parsed.data.turnstileToken,
  );
  if (turnstileError) return turnstileError;

  const values = parsed.data;

  try {
    const db = await getDb();
    try {
      await expireOverduePaymentLinks(db, request.url);
    } catch (expiryError) {
      console.error("Lazy expiry check failed during enrollment submission:", expiryError);
    }
    const settings = await getActiveEnrollmentSettings();
    if (!settings.acceptingEnrollments) {
      return NextResponse.json(
        { error: "Enrollment is currently closed. Please check back soon." },
        { status: 403 },
      );
    }
    if (!settings.currentBatch) {
      return NextResponse.json({ error: "There is no active enrollment batch." }, { status: 400 });
    }
    if (values.batchId !== settings.currentBatch.id) {
      return NextResponse.json({ error: "The active enrollment batch has changed. Please reload the form." }, { status: 409 });
    }
    const selectedSchedule = settings.schedules.find(
      (schedule) => formatEnrollmentScheduleLabel(schedule) === values.schedule,
    );
    if (!selectedSchedule) {
      return NextResponse.json({ error: "The selected class schedule is not available." }, { status: 400 });
    }
    const selectedPlan = settings.tuitionPlans.find((plan) => plan.name === values.tuitionPlan);
    if (!selectedPlan) {
      return NextResponse.json({ error: "The selected tuition plan is not available." }, { status: 400 });
    }
    if (!settings.proficiencyLevels.some((option) => option.name === values.proficiency)) {
      return NextResponse.json({ error: "The selected Spanish level is not available." }, { status: 400 });
    }
    if (!settings.learningReasons.some((option) => option.name === values.learningGoal)) {
      return NextResponse.json({ error: "The selected learning reason is not available." }, { status: 400 });
    }
    if (!settings.paymentMethods.some((method) => method.name === values.paymentMethod)) {
      return NextResponse.json({ error: "The selected payment method is not available." }, { status: 400 });
    }

    const [planRow] = await db
      .select({
        numberOfPayments: enrollmentTuitionPlans.numberOfPayments,
        downPayment: enrollmentTuitionPlans.downPayment,
        installmentDueSessions: enrollmentTuitionPlans.installmentDueSessions,
      })
      .from(enrollmentTuitionPlans)
      .where(eq(enrollmentTuitionPlans.id, selectedPlan.id))
      .limit(1);

    const totalPayments = planRow?.numberOfPayments ?? selectedPlan.numberOfPayments;
    const isInstallment = totalPayments > 1;
    const initialKind = isInstallment ? "down_payment" : "installment";
    const downPaymentAmount = planRow?.downPayment ?? 0;
    const initialAmount = isInstallment ? downPaymentAmount : selectedPlan.rate;

    const uuid = crypto.randomUUID();
    const { id: insertedRequestId, slotStatus } = await insertEnrollmentWithSlot(db, {
      uuid,
      fullName: values.fullName,
      email: values.email,
      mobile: values.mobile,
      viberWhatsapp: values.contactMethod === "Viber / WhatsApp" && values.hasDifferentViberWhatsapp
        ? nullableText(values.viberWhatsapp)
        : null,
      country: values.country,
      province: values.province,
      cityMunicipality: values.cityMunicipality,
      facebook: values.facebook,
      currentStatus: values.currentStatus,
      otherStatusDetails: nullableText(values.otherStatusDetails),
      occupation: nullableText(values.occupation),
      course: nullableText(values.course),
      proficiency: values.proficiency,
      learningGoal: values.learningGoal,
      studiedSpanish: values.studiedSpanish === "yes",
      studyDetails: nullableText(values.studyDetails),
      schedule: values.schedule,
      tuitionPlan: values.tuitionPlan,
      tuitionRate: selectedPlan.rate,
      paymentMethod: values.paymentMethod,
      leadSource: values.leadSource,
      contactMethod: values.contactMethod,
      notes: nullableText(values.notes),
      batchId: values.batchId,
      scheduleId: selectedSchedule.id,
    });

    const { env } = await getCloudflareContext({ async: true });
    const emailNotificationsEnabled =
      (env.EMAIL_NOTIFICATIONS_ENABLED || process.env.EMAIL_NOTIFICATIONS_ENABLED)?.trim() === "true";

    if (slotStatus === "WAITLISTED") {
      if (emailNotificationsEnabled) {
        const emailConfig = await emailPort.getConfig();
        if (!emailConfig.ok) {
          return NextResponse.json(
            { error: "Your enrollment was saved to the waitlist, but confirmation email delivery is temporarily unavailable." },
            { status: 503 },
          );
        }

        const firstName = values.fullName.trim().split(/\s+/)[0] || "Student";
        const waitlistHtml = await render(
          EnrollmentWaitlistEmail({
            firstName,
            fullName: values.fullName.trim(),
            batchName: settings.currentBatch.name,
            schedule: values.schedule,
            tuitionPlan: values.tuitionPlan,
          }),
        );

        const sent = await emailPort.send({
          to: values.email,
          subject: "Waitlist Confirmation | Academia de Español Rico",
          body: waitlistHtml,
          reply: emailConfig.adminEmail,
        });

        if (!sent) {
          return NextResponse.json(
            { error: "Your enrollment was added to the waitlist, but we could not send your confirmation email." },
            { status: 502 },
          );
        }
      }

      return NextResponse.json({ success: true, uuid, slotStatus: "WAITLISTED" }, { status: 201 });
    }

    const now = new Date();
    const paymentWindowMinutes = await getPaymentWindowMinutes(db);
    const expiresAt = computeExpiresAt(now, paymentWindowMinutes);
    const paymentReferenceId = crypto.randomUUID();
    const [insertedLink] = await db
      .insert(enrollmentPaymentLinks)
      .values({
        enrollmentRequestId: insertedRequestId,
        referenceId: paymentReferenceId,
        kind: initialKind,
        sequence: 1,
        amount: initialAmount,
        emailSentAt: null,
        expiresAt,
      })
      .returning({ id: enrollmentPaymentLinks.id });

    if (emailNotificationsEnabled) {
      const emailConfig = await emailPort.getConfig();
      if (!emailConfig.ok) {
        return NextResponse.json(
          { error: "Your enrollment was saved, but payment email delivery is temporarily unavailable." },
          { status: 503 },
        );
      }

      const firstName = values.fullName.trim().split(/\s+/)[0] || "Student";
      const paymentUrl = new URL(`/enrollment/pay/${paymentReferenceId}`, request.url).toString();
      const dueSessions = parseInstallmentDueSessions(planRow?.installmentDueSessions, totalPayments);
      const installmentAmounts = isInstallment
        ? computeInstallmentAmounts(selectedPlan.rate, downPaymentAmount, totalPayments)
        : [];
      const installmentSchedule = isInstallment
        ? installmentAmounts.map((amount, idx) => ({
            label: `Payment ${idx + 1} of ${totalPayments}`,
            amountFormatted: formatTuitionRate(amount),
            dueSession: dueSessions[idx] ?? null,
          }))
        : undefined;

      const acknowledgmentEmailHtml = await render(
        EnrollmentAcknowledgmentEmail({
          firstName,
          fullName: values.fullName.trim(),
          batchName: settings.currentBatch.name,
          schedule: values.schedule,
          batchStartDate: settings.currentBatch.startDate
            ? formatEnrollmentStartDate(settings.currentBatch.startDate)
            : undefined,
          tuitionPlan: values.tuitionPlan,
          paymentMethod: values.paymentMethod,
          totalRateFormatted: formatTuitionRate(selectedPlan.rate),
          tuitionRateFormatted: formatTuitionRate(initialAmount),
          downPaymentFormatted: isInstallment ? formatTuitionRate(downPaymentAmount) : undefined,
          installmentSchedule,
          paymentUrl,
          paymentDeadlineText: formatDeadlinePht(expiresAt),
        }),
      );

      const sent = await emailPort.send({
        to: values.email,
        subject: "Registration Received | Academia de Español Rico",
        body: acknowledgmentEmailHtml,
        reply: emailConfig.adminEmail,
      });

      if (!sent) {
        return NextResponse.json(
          { error: "Your enrollment was saved, but we could not send your payment instructions email." },
          { status: 502 },
        );
      }

      await db
        .update(enrollmentPaymentLinks)
        .set({ emailSentAt: new Date() })
        .where(eq(enrollmentPaymentLinks.id, insertedLink.id));
    }

    return NextResponse.json({ success: true, uuid, slotStatus: "HELD" }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Unable to save your enrollment request right now." },
      { status: 503 },
    );
  }
}
