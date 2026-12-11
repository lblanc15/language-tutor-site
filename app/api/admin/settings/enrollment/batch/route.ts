import { auth } from "@clerk/nextjs/server";
import { count, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { enrollmentBatches, enrollmentRequests } from "@/lib/db/schema";
import { getEnrollmentSettings } from "@/lib/settings/enrollment";

const createBatchSchema = z.object({
  name: z.string().trim().min(1).max(100),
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
  }),
]);

const deleteBatchSchema = z.object({
  batchId: z.number().int().positive(),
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

  const parsed = createBatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Enter a batch name of 1 to 100 characters." }, { status: 400 });
  }

  try {
    const settings = await getEnrollmentSettings();
    if (settings.batches.some((batch) => batch.name.toLocaleLowerCase() === parsed.data.name.toLocaleLowerCase())) {
      return NextResponse.json({ error: "A batch with this name already exists." }, { status: 409 });
    }

    const db = await getDb();
    await db.insert(enrollmentBatches).values({
      name: parsed.data.name,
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

  const parsed = updateBatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Enter valid batch details." }, { status: 400 });
  }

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
      const settings = await getEnrollmentSettings();
      if (settings.batches.some((item) =>
        item.id !== batch.id
        && item.name.toLocaleLowerCase() === newName.toLocaleLowerCase())) {
        return NextResponse.json({ error: "A batch with this name already exists." }, { status: 409 });
      }
      if (batch.name !== newName) {
        await db.update(enrollmentBatches)
          .set({ name: newName })
          .where(eq(enrollmentBatches.id, batch.id));
      }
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

  const parsed = deleteBatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Select a valid enrollment batch." }, { status: 400 });
  }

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
