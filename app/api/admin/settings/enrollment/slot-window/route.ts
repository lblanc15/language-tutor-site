import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminJson } from "@/lib/api/admin";
import { getDb } from "@/lib/db";
import { enrollmentSlotSettings } from "@/lib/db/schema";
import {
  ALLOWED_PAYMENT_WINDOW_MINUTES,
  DEFAULT_PAYMENT_WINDOW_MINUTES,
} from "@/lib/enrollment/slot-helpers";

const requestSchema = z
  .object({
    paymentWindowMinutes: z
      .number()
      .int()
      .refine((value) => ALLOWED_PAYMENT_WINDOW_MINUTES.includes(value), {
        message: "Select a valid payment deadline preset.",
      })
      .optional(),
    acceptingEnrollments: z.boolean().optional(),
  })
  .refine(
    (data) =>
      typeof data.paymentWindowMinutes === "number"
      || typeof data.acceptingEnrollments === "boolean",
    { message: "Provide at least one setting to update." },
  );

export async function PATCH(request: Request) {
  const parsed = await requireAdminJson(request, requestSchema, "Invalid enrollment setting update.");
  if (!parsed.success) return parsed.response;

  try {
    const db = await getDb();
    const now = new Date();
    const [existing] = await db
      .select()
      .from(enrollmentSlotSettings)
      .limit(1);

    const nextPaymentWindowMinutes =
      parsed.data.paymentWindowMinutes
      ?? existing?.paymentWindowMinutes
      ?? DEFAULT_PAYMENT_WINDOW_MINUTES;
    const nextAcceptingEnrollments =
      parsed.data.acceptingEnrollments
      ?? existing?.acceptingEnrollments
      ?? true;

    await db
      .insert(enrollmentSlotSettings)
      .values({
        id: 1,
        paymentWindowMinutes: nextPaymentWindowMinutes,
        acceptingEnrollments: nextAcceptingEnrollments,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: enrollmentSlotSettings.id,
        set: {
          paymentWindowMinutes: nextPaymentWindowMinutes,
          acceptingEnrollments: nextAcceptingEnrollments,
          updatedAt: now,
        },
      });

    return NextResponse.json({
      success: true,
      paymentWindowMinutes: nextPaymentWindowMinutes,
      acceptingEnrollments: nextAcceptingEnrollments,
    });
  } catch (error) {
    console.error("Unable to update enrollment slot settings:", error);
    return NextResponse.json(
      { error: "Unable to update enrollment settings." },
      { status: 500 },
    );
  }
}
