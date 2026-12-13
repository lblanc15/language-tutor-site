import { getCloudflareContext } from "@opennextjs/cloudflare";
import { z } from "zod";
import { getConfiguredAdminEmail } from "@/lib/settings/admin-email";

interface PlunkEmail {
  to: string;
  subject: string;
  body: string;
  reply?: string;
}

export async function getPlunkEmailConfig(): Promise<
  | { ok: true; apiKey: string; adminEmail: string }
  | { ok: false; reason: "unconfigured" | "invalid-admin-email" }
> {
  const { env } = await getCloudflareContext({ async: true });
  const rawApiKey = env.PLUNK_API_KEY || process.env.PLUNK_API_KEY;
  const apiKey = rawApiKey?.trim().replace(/^["']|["']$/g, "");
  const adminEmail = await getConfiguredAdminEmail();

  if (!apiKey || !adminEmail) {
    return { ok: false, reason: "unconfigured" };
  }
  if (!z.email().safeParse(adminEmail).success) {
    return { ok: false, reason: "invalid-admin-email" };
  }

  return { ok: true, apiKey, adminEmail };
}

export async function sendPlunkEmail(apiKey: string, payload: PlunkEmail) {
  const response = await fetch("https://next-api.useplunk.com/v1/send", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      ...payload,
      from: "contact@ricospanishacademy.com",
    }),
  });

  return response.ok;
}
