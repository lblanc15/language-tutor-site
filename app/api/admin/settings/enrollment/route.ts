import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { enrollmentSchedules, enrollmentTuitionPlans } from "@/lib/db/schema";

const tuitionPlanSchema = z.object({
  id: z.number().int().positive().optional(),
  name: z.string().trim().min(1).max(100),
  rate: z.number().int().positive(),
  numberOfPayments: z.number().int().min(1).max(12),
  active: z.boolean(),
  sortOrder: z.number().int().min(0),
});

const scheduleTimeSchema = z.string().regex(/^([01]\d|2[0-3]):(?:00|30)$/);

const scheduleSchema = z.object({
  id: z.number().int().positive().optional(),
  name: z.string().trim().min(1).max(150),
  days: z.number().int().min(1).max(127),
  startTime: scheduleTimeSchema,
  endTime: scheduleTimeSchema,
  active: z.boolean(),
  sortOrder: z.number().int().min(0),
}).superRefine((schedule, context) => {
  if (schedule.endTime <= schedule.startTime) {
    context.addIssue({
      code: "custom",
      path: ["endTime"],
      message: "End time must be after start time.",
    });
  }
});

const requestSchema = z.object({
  tuitionPlans: z.array(tuitionPlanSchema).min(1).max(20),
  schedules: z.array(scheduleSchema).min(1).max(50),
});

export async function POST(request: Request) {
  const { has } = await auth();
  if (!has({ role: "org:admin" })) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const parsed = requestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please review the tuition plans and schedules." },
      { status: 400 },
    );
  }

  try {
    const db = await getDb();
    await db.batch([
      db.delete(enrollmentTuitionPlans),
      db.delete(enrollmentSchedules),
      db.insert(enrollmentTuitionPlans).values(
        parsed.data.tuitionPlans.map((plan) => ({
          name: plan.name,
          rate: plan.rate,
          numberOfPayments: plan.numberOfPayments,
          active: plan.active,
          sortOrder: plan.sortOrder,
        })),
      ),
      db.insert(enrollmentSchedules).values(
        parsed.data.schedules.map((schedule) => ({
          name: schedule.name,
          days: schedule.days,
          startTime: schedule.startTime,
          endTime: schedule.endTime,
          active: schedule.active,
          sortOrder: schedule.sortOrder,
        })),
      ),
    ]);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Unable to update enrollment settings:", error);
    return NextResponse.json(
      { error: "Unable to update enrollment settings." },
      { status: 500 },
    );
  }
}
