import { auth } from "@clerk/nextjs/server";
import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminJson } from "@/lib/api/admin";
import { getDb } from "@/lib/db";
import { enrollmentRequests } from "@/lib/db/schema";

const requestSchema = z.object({
  isFullyPaid: z.boolean(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const parsed = await requireAdminJson(request, requestSchema, "Invalid payment status payload.");
  if (!parsed.success) return parsed.response;

  const { id } = await context.params;
  const parsedUuid = z.string().uuid().safeParse(id);
  if (!parsedUuid.success) {
    return NextResponse.json({ error: "Invalid enrollment ID." }, { status: 400 });
  }

  try {
    const { userId } = await auth();
    const db = await getDb();
    const [existing] = await db
      .select({
        id: enrollmentRequests.id,
        status: enrollmentRequests.status,
      })
      .from(enrollmentRequests)
      .where(eq(enrollmentRequests.uuid, parsedUuid.data))
      .limit(1);

    if (!existing) {
      return NextResponse.json({ error: "Enrollment request not found." }, { status: 404 });
    }

    const now = new Date();
    const nextStatus = parsed.data.isFullyPaid
      ? (existing.status === "ARCHIVED" ? "ARCHIVED" : "ENROLLED")
      : (existing.status === "ENROLLED" ? "NEW" : existing.status);

    await db
      .update(enrollmentRequests)
      .set({
        isFullyPaid: parsed.data.isFullyPaid,
        paidVerifiedAt: parsed.data.isFullyPaid ? now : null,
        paidVerifiedBy: parsed.data.isFullyPaid ? (userId ?? null) : null,
        status: nextStatus,
        updatedAt: now,
      })
      .where(eq(enrollmentRequests.id, existing.id));

    return NextResponse.json({
      success: true,
      isFullyPaid: parsed.data.isFullyPaid,
      paidVerifiedAt: parsed.data.isFullyPaid ? now.toISOString() : null,
    });
  } catch (error) {
    console.error("Unable to update enrollment payment status:", error);
    return NextResponse.json(
      { error: "Unable to update payment status." },
      { status: 500 },
    );
  }
}
