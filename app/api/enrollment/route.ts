import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { enrollmentRequests } from "@/lib/db/schema";
import { enrollmentSchema, enrollmentTuitionPlanRates } from "@/lib/enrollment-registration";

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

  const parsed = enrollmentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please review the submitted enrollment details." },
      { status: 400 },
    );
  }

  const values = parsed.data;

  try {
    const db = await getDb();
    await db.insert(enrollmentRequests).values({
      fullName: values.fullName,
      email: values.email,
      mobile: values.mobile,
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
      tuitionRate: enrollmentTuitionPlanRates[values.tuitionPlan],
      paymentMethod: values.paymentMethod,
      leadSource: values.leadSource,
      contactMethod: values.contactMethod,
      notes: nullableText(values.notes),
    });

    return NextResponse.json({ success: true }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Unable to save your enrollment request right now." },
      { status: 503 },
    );
  }
}
