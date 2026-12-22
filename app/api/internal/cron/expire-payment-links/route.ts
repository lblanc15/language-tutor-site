import { getCloudflareContext } from "@opennextjs/cloudflare";
import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { expireOverduePaymentLinks } from "@/lib/enrollment/slots";

const CRON_SECRET_HEADER = "x-cron-secret";

function constantTimeEquals(a: string, b: string): boolean {
  const encoder = new TextEncoder();
  const aBytes = encoder.encode(a);
  const bBytes = encoder.encode(b);
  if (aBytes.length !== bBytes.length) return false;

  let diff = 0;
  for (let i = 0; i < aBytes.length; i += 1) {
    diff |= aBytes[i] ^ bBytes[i];
  }
  return diff === 0;
}

async function getCronSecret(): Promise<string | undefined> {
  try {
    const context = await getCloudflareContext({ async: true });
    const env = context.env as unknown as Record<string, string | undefined>;
    if (env.CRON_SECRET) return env.CRON_SECRET;
  } catch {
    // Fallback for local Node.js dev server where Cloudflare context isn't present.
  }
  return process.env.CRON_SECRET;
}

export async function POST(request: Request) {
  const expectedSecret = await getCronSecret();
  if (!expectedSecret) {
    return NextResponse.json(
      { error: "Scheduled expiration secret is not configured." },
      { status: 503 },
    );
  }

  const providedSecret = request.headers.get(CRON_SECRET_HEADER) ?? "";
  if (!providedSecret || !constantTimeEquals(providedSecret, expectedSecret)) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  try {
    const db = await getDb();
    const result = await expireOverduePaymentLinks(db, request.url);
    return NextResponse.json({ success: true, expiredCount: result.expiredCount });
  } catch (error) {
    console.error("Scheduled expiration run failed:", error);
    return NextResponse.json(
      { error: "Unable to process expired payment links." },
      { status: 500 },
    );
  }
}
