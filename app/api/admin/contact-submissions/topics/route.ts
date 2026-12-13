import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminJson } from "@/lib/api/admin";
import { getDb } from "@/lib/db";
import { contactInquiryTopics } from "@/lib/db/schema";

const createTopicSchema = z.object({
  topic: z.string().trim().min(1).max(80),
});

const deleteTopicSchema = z.object({
  id: z.number().int().positive(),
});

export async function POST(request: Request) {
  const parsed = await requireAdminJson(request, createTopicSchema, "Enter a topic with 1 to 80 characters.");
  if (!parsed.success) return parsed.response;

  try {
    const db = await getDb();
    const [topic] = await db
      .insert(contactInquiryTopics)
      .values({ topic: parsed.data.topic })
      .onConflictDoNothing()
      .returning({
        id: contactInquiryTopics.id,
        topic: contactInquiryTopics.topic,
      });

    if (!topic) {
      return NextResponse.json({ error: "That inquiry topic already exists." }, { status: 409 });
    }

    return NextResponse.json({ topic });
  } catch {
    return NextResponse.json({ error: "Unable to add the inquiry topic right now." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const parsed = await requireAdminJson(request, deleteTopicSchema, "Invalid inquiry topic ID.");
  if (!parsed.success) return parsed.response;

  try {
    const db = await getDb();
    const [deletedTopic] = await db
      .delete(contactInquiryTopics)
      .where(eq(contactInquiryTopics.id, parsed.data.id))
      .returning({ id: contactInquiryTopics.id });

    if (!deletedTopic) {
      return NextResponse.json({ error: "Inquiry topic not found." }, { status: 404 });
    }

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Unable to remove the inquiry topic right now." }, { status: 500 });
  }
}
