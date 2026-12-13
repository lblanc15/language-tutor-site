import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminJson } from "@/lib/api/admin";
import { getDb } from "@/lib/db";
import { contactSubmissions } from "@/lib/db/schema";

const deleteSubmissionSchema = z.object({
  submissionId: z.number().int().positive(),
});

export async function DELETE(request: Request) {
  const parsed = await requireAdminJson(request, deleteSubmissionSchema, "Invalid contact submission ID.");
  if (!parsed.success) return parsed.response;

  try {
    const db = await getDb();
    const [deletedSubmission] = await db
      .delete(contactSubmissions)
      .where(eq(contactSubmissions.id, parsed.data.submissionId))
      .returning({ id: contactSubmissions.id });

    if (!deletedSubmission) {
      return NextResponse.json({ error: "Contact submission not found." }, { status: 404 });
    }

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Unable to delete the contact submission right now." }, { status: 500 });
  }
}
