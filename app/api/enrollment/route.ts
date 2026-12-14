import { getCloudflareContext } from "@opennextjs/cloudflare";
import { render } from "@react-email/render";
import { NextResponse } from "next/server";
import { EnrollmentPaymentEmail } from "@/app/email-templates/plunk";
import { parseJsonBody } from "@/lib/api/admin";
import { getDb } from "@/lib/db";
import { enrollmentRequests } from "@/lib/db/schema";
import { getPlunkEmailConfig, sendPlunkEmail } from "@/lib/email/send-plunk-email";
import { enrollmentSubmissionSchema } from "@/lib/enrollment-request/schema";
import { getActiveEnrollmentSettings } from "@/lib/settings/enrollment";
import { formatEnrollmentScheduleLabel } from "@/lib/settings/enrollment-days";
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

  const values = parsed.data;

  try {
    const db = await getDb();
    const settings = await getActiveEnrollmentSettings();
    if (!settings.currentBatch) {
      return NextResponse.json({ error: "There is no active enrollment batch." }, { status: 400 });
    }
    if (values.batchId !== settings.currentBatch.id) {
      return NextResponse.json({ error: "The active enrollment batch has changed. Please reload the form." }, { status: 409 });
    }
    const validScheduleLabels = new Set(settings.schedules.map(formatEnrollmentScheduleLabel));
    if (!validScheduleLabels.has(values.schedule)) {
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

    const uuid = crypto.randomUUID();
    await db.insert(enrollmentRequests).values({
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
    });

    const { env } = await getCloudflareContext({ async: true });
    const emailNotificationsEnabled =
      (env.EMAIL_NOTIFICATIONS_ENABLED || process.env.EMAIL_NOTIFICATIONS_ENABLED)?.trim() === "true";

    if (emailNotificationsEnabled) {
      const emailConfig = await getPlunkEmailConfig();
      if (!emailConfig.ok) {
        return NextResponse.json(
          { error: "Your enrollment was saved, but payment email delivery is temporarily unavailable." },
          { status: 503 },
        );
      }

      const firstName = values.fullName.trim().split(/\s+/)[0] || "Student";
      const paymentUrl = new URL(`/enrollment/pay/${uuid}`, request.url).toString();
      const paymentEmailHtml = await render(
        EnrollmentPaymentEmail({
          firstName,
          referenceId: uuid,
          batchName: settings.currentBatch.name,
          schedule: values.schedule,
          tuitionPlan: values.tuitionPlan,
          tuitionRateFormatted: formatTuitionRate(selectedPlan.rate),
          paymentMethod: values.paymentMethod,
          paymentUrl,
        }),
      );

      const sent = await sendPlunkEmail(emailConfig.apiKey, {
        to: values.email,
        subject: `Complete Your Tuition Payment (${settings.currentBatch.name}) | Academia de Español Rico`,
        body: paymentEmailHtml,
        reply: emailConfig.adminEmail,
      });

      if (!sent) {
        return NextResponse.json(
          { error: "Your enrollment was saved, but we could not send your payment instructions email." },
          { status: 502 },
        );
      }
    }

    return NextResponse.json({ success: true, uuid }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Unable to save your enrollment request right now." },
      { status: 503 },
    );
  }
}
