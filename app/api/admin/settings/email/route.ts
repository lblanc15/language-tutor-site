import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminJson } from "@/lib/api/admin";
import { getDb } from "@/lib/db";
import { adminEmailSettings } from "@/lib/db/schema";
import { ADMIN_EMAIL_SETTINGS_ID } from "@/lib/settings/admin-email";

const requestSchema = z.object({
  email: z.string().trim().max(254).pipe(z.email()),
});

export async function POST(request: Request) {
  const parsed = await requireAdminJson(request, requestSchema, "Enter a valid email address.");
  if (!parsed.success) return parsed.response;

  try {
    const now = new Date();
    const db = await getDb();

    await db
      .insert(adminEmailSettings)
      .values({
        id: ADMIN_EMAIL_SETTINGS_ID,
        activeEmail: parsed.data.email,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: adminEmailSettings.id,
        set: {
          activeEmail: parsed.data.email,
          updatedAt: now,
        },
      });

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json(
      { error: "Unable to update the admin email right now." },
      { status: 500 },
    );
  }
}
