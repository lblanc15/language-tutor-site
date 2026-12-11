import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { enrollmentRequests } from "@/lib/db/schema";
import { enrollmentSubmissionSchema } from "@/lib/enrollment-request/schema";
import { getActiveEnrollmentSettings } from "@/lib/settings/enrollment";

function nullableText(value: string) {
  return value.trim() || null;
}

export async function POST(request: Request) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const parsed = enrollmentSubmissionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please review the submitted enrollment details." },
      { status: 400 },
    );
  }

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

    await db.insert(enrollmentRequests).values({
      fullName: values.fullName,
      email: values.email,
      mobile: values.mobile,
      country: values.country,
      province: values.province,
      cityMunicipality: values.cityMunicipality,
      facebook: values.facebook,
      currentStatus: values.currentStatus,
      otherStatusDetails: nullableText(values.otherStatusDetails),
      occupation: nullableText(values.occupation),
      school: nullableText(values.school),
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

    return NextResponse.json({ success: true }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Unable to save your enrollment request right now." },
      { status: 503 },
    );
  }
}
