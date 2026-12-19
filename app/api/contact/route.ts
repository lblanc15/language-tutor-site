import { NextResponse } from "next/server";
import { render } from "@react-email/render";
import { ContactAdminEmail, ContactConfirmationEmail } from "@/app/email-templates/plunk";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { eq } from "drizzle-orm";
import { parseJsonBody } from "@/lib/api/admin";
import { contactFormSchema } from "@/lib/contact/schema";
import { getDb } from "@/lib/db";
import { contactInquiryTopics, contactSubmissions } from "@/lib/db/schema";
import { getPlunkEmailConfig, sendPlunkEmail } from "@/lib/email/send-plunk-email";
import { requireTurnstileVerification } from "@/lib/turnstile";

export async function POST(request: Request) {
  try {
    const parsed = await parseJsonBody(
      request,
      contactFormSchema,
      "Please check the submitted contact details.",
    );
    if (!parsed.success) return parsed.response;

    const turnstileError = await requireTurnstileVerification(
      request,
      parsed.data.turnstileToken,
    );
    if (turnstileError) return turnstileError;

    const { name, email, inquiryTopic, message } = parsed.data;

    try {
      const db = await getDb();
      const [activeTopic] = await db
        .select({ id: contactInquiryTopics.id })
        .from(contactInquiryTopics)
        .where(eq(contactInquiryTopics.topic, inquiryTopic))
        .limit(1);

      if (!activeTopic) {
        return NextResponse.json(
          { error: "Please select a valid inquiry topic." },
          { status: 400 },
        );
      }

      await db.insert(contactSubmissions).values({
        name,
        email,
        inquiryTopic,
        message,
      });
    } catch {
      return NextResponse.json(
        { error: "We could not save your message. Please try again." },
        { status: 503 },
      );
    }

    const { env } = await getCloudflareContext({ async: true });
    const emailNotificationsEnabled =
      (env.EMAIL_NOTIFICATIONS_ENABLED || process.env.EMAIL_NOTIFICATIONS_ENABLED)?.trim() ===
      "true";

    // Emails are opt-in: when disabled, submissions are only saved to D1 (visible in /admin).
    if (!emailNotificationsEnabled) {
      return NextResponse.json({ success: true });
    }

    const emailConfig = await getPlunkEmailConfig();
    if (!emailConfig.ok) {
      return NextResponse.json(
        { error: "Your message was saved, but notification is temporarily unavailable." },
        { status: 503 },
      );
    }

    const adminUrl = new URL("/admin", request.url).toString();
    const [adminEmailHtml, confirmationEmailHtml] = await Promise.all([
      render(ContactAdminEmail({ name, email, message, adminUrl })),
      render(ContactConfirmationEmail({ name })),
    ]);

    const [adminEmailSent, confirmationEmailSent] = await Promise.all([
      sendPlunkEmail(emailConfig.apiKey, {
        to: emailConfig.adminEmail,
        subject: `[New Contact Inquiry] ${name}`,
        body: adminEmailHtml,
        reply: email,
      }),
      sendPlunkEmail(emailConfig.apiKey, {
        to: email,
        subject: "We received your inquiry | Academia de Espanol Rico",
        body: confirmationEmailHtml,
        reply: emailConfig.adminEmail,
      }),
    ]);

    if (!adminEmailSent || !confirmationEmailSent) {
      return NextResponse.json(
        { error: "Your message was saved, but notification is temporarily unavailable." },
        { status: 502 },
      );
    }

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 },
    );
  }
}
