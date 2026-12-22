import { count, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminJson } from "@/lib/api/admin";
import { getDb } from "@/lib/db";
import { enrollmentBatches, enrollmentScheduleDays, enrollmentSchedules } from "@/lib/db/schema";
import { sendAggregatedSlotsOpenedEmail } from "@/lib/enrollment/slots";
import { getEnrollmentSettings } from "@/lib/settings/enrollment";
import { normalizeEnrollmentDayIds } from "@/lib/settings/enrollment-days";

const scheduleTimeSchema = z.string().regex(/^([01]\d|2[0-3]):(?:00|30)$/);

const scheduleDetailsSchema = z.object({
  name: z.string().trim().min(1, "Enter a schedule name.").max(150),
  dayIds: z.array(z.number().int().min(0).max(6)).min(1, "Select at least one class day.").max(7),
  startTime: scheduleTimeSchema,
  endTime: scheduleTimeSchema,
  maxSlots: z.number().int().min(1, "Enter at least 1 slot.").max(500),
});

function validateScheduleTimes(startTime: string, endTime: string, context: z.RefinementCtx) {
  if (endTime <= startTime) {
    context.addIssue({
      code: "custom",
      path: ["endTime"],
      message: "End time must be after start time.",
    });
  }
}

const createScheduleSchema = scheduleDetailsSchema.superRefine((schedule, context) => {
  validateScheduleTimes(schedule.startTime, schedule.endTime, context);
});

const updateScheduleSchema = z.discriminatedUnion("action", [
  scheduleDetailsSchema.extend({
    action: z.literal("update"),
    scheduleId: z.number().int().positive(),
  }).superRefine((schedule, context) => {
    validateScheduleTimes(schedule.startTime, schedule.endTime, context);
  }),
  z.object({
    action: z.literal("toggle"),
    scheduleId: z.number().int().positive(),
  }),
  z.object({
    action: z.literal("reorder"),
    scheduleIds: z.array(z.number().int().positive()).min(1).max(50),
  }),
]);

const deleteScheduleSchema = z.object({
  scheduleId: z.number().int().positive(),
});

export async function POST(request: Request) {
  const parsed = await requireAdminJson(request, createScheduleSchema);
  if (!parsed.success) return parsed.response;

  const dayIds = normalizeEnrollmentDayIds(parsed.data.dayIds);
  if (dayIds.length === 0) {
    return NextResponse.json({ error: "Select at least one class day." }, { status: 400 });
  }

  try {
    const db = await getDb();
    const existing = await db
      .select({ id: enrollmentSchedules.id, sortOrder: enrollmentSchedules.sortOrder })
      .from(enrollmentSchedules);

    if (existing.length >= 50) {
      return NextResponse.json({ error: "Maximum of 50 schedules reached." }, { status: 409 });
    }

    const nextSortOrder = existing.reduce((max, item) => Math.max(max, item.sortOrder), -1) + 1;
    const [created] = await db
      .insert(enrollmentSchedules)
      .values({
        name: parsed.data.name,
        startTime: parsed.data.startTime,
        endTime: parsed.data.endTime,
        maxSlots: parsed.data.maxSlots,
        active: true,
        sortOrder: nextSortOrder,
      })
      .returning({ id: enrollmentSchedules.id });

    if (!created) {
      return NextResponse.json({ error: "Unable to add the schedule." }, { status: 500 });
    }

    await db.insert(enrollmentScheduleDays).values(
      dayIds.map((dayId) => ({ scheduleId: created.id, dayId })),
    );

    const updatedSettings = await getEnrollmentSettings();
    return NextResponse.json({ success: true, schedules: updatedSettings.schedules });
  } catch (error) {
    console.error("Unable to add class schedule:", error);
    return NextResponse.json({ error: "Unable to add the schedule." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const parsed = await requireAdminJson(request, updateScheduleSchema);
  if (!parsed.success) return parsed.response;

  try {
    const db = await getDb();

    if (parsed.data.action === "reorder") {
      const uniqueIds = new Set(parsed.data.scheduleIds);
      if (uniqueIds.size !== parsed.data.scheduleIds.length) {
        return NextResponse.json({ error: "Invalid schedule order." }, { status: 400 });
      }

      const existing = await db
        .select({ id: enrollmentSchedules.id })
        .from(enrollmentSchedules);
      if (
        existing.length !== parsed.data.scheduleIds.length
        || existing.some((item) => !uniqueIds.has(item.id))
      ) {
        return NextResponse.json({ error: "Schedule list is out of date. Refresh and try again." }, { status: 409 });
      }

      const [firstScheduleId, ...restScheduleIds] = parsed.data.scheduleIds;
      const updateSortOrder = (scheduleId: number, index: number) =>
        db
          .update(enrollmentSchedules)
          .set({ sortOrder: index })
          .where(eq(enrollmentSchedules.id, scheduleId));

      await db.batch([
        updateSortOrder(firstScheduleId, 0),
        ...restScheduleIds.map((scheduleId, index) => updateSortOrder(scheduleId, index + 1)),
      ]);

      const updatedSettings = await getEnrollmentSettings();
      return NextResponse.json({ success: true, schedules: updatedSettings.schedules });
    }

    const [schedule] = await db
      .select()
      .from(enrollmentSchedules)
      .where(eq(enrollmentSchedules.id, parsed.data.scheduleId))
      .limit(1);

    if (!schedule) {
      return NextResponse.json({ error: "The selected schedule does not exist." }, { status: 404 });
    }

    if (parsed.data.action === "toggle") {
      const days = await db
        .select({ dayId: enrollmentScheduleDays.dayId })
        .from(enrollmentScheduleDays)
        .where(eq(enrollmentScheduleDays.scheduleId, schedule.id));

      if (!schedule.active && (days.length === 0 || !schedule.startTime || !schedule.endTime)) {
        return NextResponse.json(
          { error: "Set class days and time before activating this schedule." },
          { status: 400 },
        );
      }

      await db
        .update(enrollmentSchedules)
        .set({ active: !schedule.active })
        .where(eq(enrollmentSchedules.id, schedule.id));

      const updatedSettings = await getEnrollmentSettings();
      return NextResponse.json({ success: true, schedules: updatedSettings.schedules });
    }

    const dayIds = normalizeEnrollmentDayIds(parsed.data.dayIds);
    if (dayIds.length === 0) {
      return NextResponse.json({ error: "Select at least one class day." }, { status: 400 });
    }

    await db.batch([
      db
        .update(enrollmentSchedules)
        .set({
          name: parsed.data.name,
          startTime: parsed.data.startTime,
          endTime: parsed.data.endTime,
          maxSlots: parsed.data.maxSlots,
        })
        .where(eq(enrollmentSchedules.id, schedule.id)),
      db
        .delete(enrollmentScheduleDays)
        .where(eq(enrollmentScheduleDays.scheduleId, schedule.id)),
      db
        .insert(enrollmentScheduleDays)
        .values(dayIds.map((dayId) => ({ scheduleId: schedule.id, dayId }))),
    ]);

    if (parsed.data.maxSlots > schedule.maxSlots) {
      const [activeBatch] = await db
        .select({ id: enrollmentBatches.id, name: enrollmentBatches.name })
        .from(enrollmentBatches)
        .where(eq(enrollmentBatches.active, true))
        .limit(1);

      if (activeBatch) {
        try {
          await sendAggregatedSlotsOpenedEmail({
            db,
            baseUrl: request.url,
            batchId: activeBatch.id,
            batchName: activeBatch.name,
            raisedScheduleIds: [schedule.id],
          });
        } catch (emailError) {
          console.error("Unable to send slots opened email:", emailError);
        }
      }
    }

    const updatedSettings = await getEnrollmentSettings();
    return NextResponse.json({ success: true, schedules: updatedSettings.schedules });
  } catch (error) {
    console.error("Unable to update class schedule:", error);
    return NextResponse.json({ error: "Unable to update the schedule." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const parsed = await requireAdminJson(request, deleteScheduleSchema, "Select a valid class schedule.");
  if (!parsed.success) return parsed.response;

  try {
    const db = await getDb();
    const [schedule] = await db
      .select({ id: enrollmentSchedules.id })
      .from(enrollmentSchedules)
      .where(eq(enrollmentSchedules.id, parsed.data.scheduleId))
      .limit(1);

    if (!schedule) {
      return NextResponse.json({ error: "The selected schedule does not exist." }, { status: 404 });
    }

    const [total] = await db
      .select({ scheduleCount: count() })
      .from(enrollmentSchedules);
    if (total.scheduleCount <= 1) {
      return NextResponse.json(
        { error: "Keep at least one class schedule." },
        { status: 409 },
      );
    }

    await db.batch([
      db
        .delete(enrollmentScheduleDays)
        .where(eq(enrollmentScheduleDays.scheduleId, schedule.id)),
      db
        .delete(enrollmentSchedules)
        .where(eq(enrollmentSchedules.id, schedule.id)),
    ]);

    const updatedSettings = await getEnrollmentSettings();
    return NextResponse.json({ success: true, schedules: updatedSettings.schedules });
  } catch (error) {
    console.error("Unable to delete class schedule:", error);
    return NextResponse.json({ error: "Unable to delete the schedule." }, { status: 500 });
  }
}
