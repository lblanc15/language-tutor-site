import { render } from "@react-email/render";
import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { ContactReplyEmail } from "@/app/email-templates/plunk";
import { requireAdminJson } from "@/lib/api/admin";
import { getDb } from "@/lib/db";
import { contactSubmissionReplies, contactSubmissions } from "@/lib/db/schema";
import { emailPort } from "@/lib/ports";

const replySchema = z.object({
  submissionId: z.number().int().positive(),
  message: z.string().trim().min(1, "Message is required.").max(10000),
});

export async function POST(request: Request) {
  const parsed = await requireAdminJson(request, replySchema, "Enter a message before sending.");
  if (!parsed.success) return parsed.response;

  try {
    const db = await getDb();
    const [submission] = await db
      .select()
      .from(contactSubmissions)
      .where(eq(contactSubmissions.id, parsed.data.submissionId))
      .limit(1);

    if (!submission) {
      return NextResponse.json({ error: "Contact submission not found." }, { status: 404 });
    }

    const [existingReply] = await db
      .select({ id: contactSubmissionReplies.id })
      .from(contactSubmissionReplies)
      .where(eq(contactSubmissionReplies.submissionId, submission.id))
      .limit(1);

    if (existingReply) {
      return NextResponse.json(
        { error: "A reply has already been sent. Continue the thread via personal email." },
        { status: 409 },
      );
    }

    const emailConfig = await emailPort.getConfig();
    if (!emailConfig.ok) {
      return NextResponse.json(
        {
          error: emailConfig.reason === "invalid-admin-email"
            ? "The active admin email address is invalid."
            : "Email sending is not configured.",
        },
        { status: 503 },
      );
    }

    const emailHtml = await render(
      ContactReplyEmail({ name: submission.name, message: parsed.data.message }),
    );

    let claimedReplyId: number;
    try {
      const [insertedReply] = await db
        .insert(contactSubmissionReplies)
        .values({
          submissionId: submission.id,
          message: parsed.data.message,
        })
        .returning({ id: contactSubmissionReplies.id });
      claimedReplyId = insertedReply.id;
    } catch (insertError) {
      const causeMessage = insertError instanceof Error && insertError.cause instanceof Error
        ? insertError.cause.message
        : "";
      const fullMessage = `${insertError instanceof Error ? insertError.message : ""} ${causeMessage}`.toLowerCase();
      if (fullMessage.includes("unique")) {
        return NextResponse.json(
          { error: "A reply has already been sent. Continue the thread via personal email." },
          { status: 409 },
        );
      }
      throw insertError;
    }

    let sent = false;
    try {
      sent = await emailPort.send({
        to: submission.email,
        subject: "Re: Your inquiry | Academia de Espanol Rico",
        body: emailHtml,
        reply: emailConfig.adminEmail,
      });
    } catch {
      sent = false;
    }

    if (!sent) {
      await db
        .delete(contactSubmissionReplies)
        .where(eq(contactSubmissionReplies.id, claimedReplyId));
      return NextResponse.json({ error: "Unable to send the reply right now. Please try again." }, { status: 502 });
    }

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Unable to send the reply right now." }, { status: 500 });
  }
}
