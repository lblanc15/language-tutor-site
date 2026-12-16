import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import {
  getEnrollmentRetentionDays,
  isEnrollmentEligibleForDeletion,
} from "@/app/admin/enrollments/helpers";
import { requireAdmin } from "@/lib/api/admin";
import { getDb } from "@/lib/db";
import { enrollmentRequests } from "@/lib/db/schema";

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const authError = await requireAdmin();
  if (authError) return authError;

  const { id } = await context.params;
  const parsedUuid = z.string().uuid().safeParse(id);
  if (!parsedUuid.success) {
    return NextResponse.json({ error: "Invalid enrollment ID." }, { status: 400 });
  }

  try {
    const db = await getDb();
    const [existing] = await db
      .select({
        id: enrollmentRequests.id,
        status: enrollmentRequests.status,
        createdAt: enrollmentRequests.createdAt,
      })
      .from(enrollmentRequests)
      .where(eq(enrollmentRequests.uuid, parsedUuid.data))
      .limit(1);

    if (!existing) {
      return NextResponse.json({ error: "Enrollment record not found." }, { status: 404 });
    }

    if (!isEnrollmentEligibleForDeletion(existing.status, existing.createdAt)) {
      const retentionDays = getEnrollmentRetentionDays(existing.status);
      return NextResponse.json(
        {
          error: `This record has not yet reached its ${retentionDays}-day retention period and cannot be deleted from the admin panel.`,
        },
        { status: 403 },
      );
    }

    await db
      .delete(enrollmentRequests)
      .where(eq(enrollmentRequests.id, existing.id));

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Unable to delete enrollment record:", error);
    return NextResponse.json(
      { error: "Unable to delete this enrollment record." },
      { status: 500 },
    );
  }
}
