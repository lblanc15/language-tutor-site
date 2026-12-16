import { count, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminJson } from "@/lib/api/admin";
import { getDb } from "@/lib/db";
import { enrollmentBatches, enrollmentRequests } from "@/lib/db/schema";
import { getEnrollmentSettings } from "@/lib/settings/enrollment";

const batchStartDateSchema = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Select a valid batch start date.");

const createBatchSchema = z.object({
  name: z.string().trim().min(1).max(100),
  startDate: batchStartDateSchema,
});

const updateBatchSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("activate"),
    batchId: z.number().int().positive(),
  }),
  z.object({
    action: z.literal("rename"),
    batchId: z.number().int().positive(),
    name: z.string().trim().min(1).max(100),
    startDate: batchStartDateSchema,
  }),
  z.object({
    action: z.literal("set-start-date"),
    batchId: z.number().int().positive(),
    startDate: batchStartDateSchema,
  }),
]);

const deleteBatchSchema = z.object({
  batchId: z.number().int().positive(),
});

export async function POST(request: Request) {
  const parsed = await requireAdminJson(request, createBatchSchema, "Enter a batch name of 1 to 100 characters.");
  if (!parsed.success) return parsed.response;

  try {
    const settings = await getEnrollmentSettings();
    if (settings.batches.some((batch) => batch.name.toLocaleLowerCase() === parsed.data.name.toLocaleLowerCase())) {
      return NextResponse.json({ error: "A batch with this name already exists." }, { status: 409 });
    }

    const db = await getDb();
    await db.insert(enrollmentBatches).values({
      name: parsed.data.name,
      startDate: parsed.data.startDate || null,
      active: !settings.currentBatch,
    });

    const updatedSettings = await getEnrollmentSettings();
    return NextResponse.json({ success: true, batches: updatedSettings.batches });
  } catch (error) {
    console.error("Unable to add enrollment batch:", error);
    return NextResponse.json({ error: "Unable to add the batch." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const parsed = await requireAdminJson(request, updateBatchSchema, "Enter valid batch details.");
  if (!parsed.success) return parsed.response;

  try {
    const db = await getDb();
    const [batch] = await db
      .select({ id: enrollmentBatches.id, active: enrollmentBatches.active, name: enrollmentBatches.name })
      .from(enrollmentBatches)
      .where(eq(enrollmentBatches.id, parsed.data.batchId))
      .limit(1);
    if (!batch) {
      return NextResponse.json({ error: "The selected batch does not exist." }, { status: 404 });
    }

    if (parsed.data.action === "rename") {
      const newName = parsed.data.name;
      const newStartDate = parsed.data.startDate || null;
      const settings = await getEnrollmentSettings();
      if (settings.batches.some((item) =>
        item.id !== batch.id
        && item.name.toLocaleLowerCase() === newName.toLocaleLowerCase())) {
        return NextResponse.json({ error: "A batch with this name already exists." }, { status: 409 });
      }
      await db.update(enrollmentBatches)
        .set({ name: newName, startDate: newStartDate })
        .where(eq(enrollmentBatches.id, batch.id));
    } else if (parsed.data.action === "set-start-date") {
      await db.update(enrollmentBatches)
        .set({ startDate: parsed.data.startDate || null })
        .where(eq(enrollmentBatches.id, batch.id));
    } else if (!batch.active) {
      await db.batch([
        db.update(enrollmentBatches)
          .set({ active: false })
          .where(eq(enrollmentBatches.active, true)),
        db.update(enrollmentBatches)
          .set({ active: true })
          .where(eq(enrollmentBatches.id, batch.id)),
      ]);
    }

    const updatedSettings = await getEnrollmentSettings();
    return NextResponse.json({ success: true, batches: updatedSettings.batches });
  } catch (error) {
    console.error("Unable to update enrollment batch:", error);
    return NextResponse.json({ error: "Unable to update the batch." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const parsed = await requireAdminJson(request, deleteBatchSchema, "Select a valid enrollment batch.");
  if (!parsed.success) return parsed.response;

  try {
    const db = await getDb();
    const [batch] = await db
      .select({ id: enrollmentBatches.id, active: enrollmentBatches.active })
      .from(enrollmentBatches)
      .where(eq(enrollmentBatches.id, parsed.data.batchId))
      .limit(1);
    if (!batch) {
      return NextResponse.json({ error: "The selected batch does not exist." }, { status: 404 });
    }
    if (batch.active) {
      return NextResponse.json({ error: "Activate a different batch before deleting this one." }, { status: 409 });
    }

    const [usage] = await db
      .select({ requestCount: count() })
      .from(enrollmentRequests)
      .where(eq(enrollmentRequests.batchId, batch.id));
    if (usage.requestCount > 0) {
      return NextResponse.json(
        { error: "This batch has enrollment requests and cannot be deleted." },
        { status: 409 },
      );
    }

    await db.delete(enrollmentBatches).where(eq(enrollmentBatches.id, batch.id));
    const updatedSettings = await getEnrollmentSettings();
    return NextResponse.json({ success: true, batches: updatedSettings.batches });
  } catch (error) {
    console.error("Unable to delete enrollment batch:", error);
    return NextResponse.json({ error: "Unable to delete the batch." }, { status: 500 });
  }
}
