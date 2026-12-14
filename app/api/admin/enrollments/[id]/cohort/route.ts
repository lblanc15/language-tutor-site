import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminJson } from "@/lib/api/admin";
import { getDb } from "@/lib/db";
import {
  enrollmentPaymentLinks,
  enrollmentRequests,
  enrollmentTuitionPlans,
} from "@/lib/db/schema";

const requestSchema = z.object({
  enrolled: z.boolean(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const parsed = await requireAdminJson(request, requestSchema, "Invalid enrollment payload.");
  if (!parsed.success) return parsed.response;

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
        tuitionPlan: enrollmentRequests.tuitionPlan,
        isFullyPaid: enrollmentRequests.isFullyPaid,
      })
      .from(enrollmentRequests)
      .where(eq(enrollmentRequests.uuid, parsedUuid.data))
      .limit(1);

    if (!existing) {
      return NextResponse.json({ error: "Enrollment request not found." }, { status: 404 });
    }

    if (parsed.data.enrolled && !existing.isFullyPaid) {
      const [plan] = await db
        .select({ numberOfPayments: enrollmentTuitionPlans.numberOfPayments })
        .from(enrollmentTuitionPlans)
        .where(eq(enrollmentTuitionPlans.name, existing.tuitionPlan))
        .limit(1);

      const isInstallment = (plan?.numberOfPayments ?? 1) > 1;
      if (!isInstallment) {
        return NextResponse.json(
          { error: "Verify tuition payment before confirming enrollment." },
          { status: 400 },
        );
      }

      const [dpLink] = await db
        .select({ isPaid: enrollmentPaymentLinks.isPaid })
        .from(enrollmentPaymentLinks)
        .where(
          and(
            eq(enrollmentPaymentLinks.enrollmentRequestId, existing.id),
            eq(enrollmentPaymentLinks.kind, "down_payment"),
            eq(enrollmentPaymentLinks.sequence, 1),
          ),
        )
        .limit(1);

      if (!dpLink?.isPaid) {
        return NextResponse.json(
          { error: "Verify the down payment before confirming enrollment." },
          { status: 400 },
        );
      }
    }

    await db
      .update(enrollmentRequests)
      .set({
        status: parsed.data.enrolled ? "ENROLLED" : "NEW",
        updatedAt: new Date(),
      })
      .where(eq(enrollmentRequests.id, existing.id));

    return NextResponse.json({
      success: true,
      isEnrolled: parsed.data.enrolled,
    });
  } catch (error) {
    console.error("Unable to update enrollment status:", error);
    return NextResponse.json(
      { error: "Unable to update enrollment status." },
      { status: 500 },
    );
  }
}
