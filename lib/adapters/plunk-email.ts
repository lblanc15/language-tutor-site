import "server-only";

import { getCloudflareContext } from "@opennextjs/cloudflare";
import { z } from "zod";
import type { EmailConfigResult, EmailMessage, EmailPort } from "@/lib/ports/email";
import { getConfiguredAdminEmail } from "@/lib/settings/admin-email";

const FROM_ADDRESS = "contact@ricospanishacademy.com";

async function resolvePlunkApiKey(): Promise<string | null> {
  const { env } = await getCloudflareContext({ async: true });
  const rawApiKey = env.PLUNK_API_KEY || process.env.PLUNK_API_KEY;
  const apiKey = rawApiKey?.trim().replace(/^["']|["']$/g, "");
  return apiKey || null;
}

export class PlunkEmailAdapter implements EmailPort {
  async getConfig(): Promise<EmailConfigResult> {
    const apiKey = await resolvePlunkApiKey();
    const adminEmail = await getConfiguredAdminEmail();

    if (!apiKey || !adminEmail) {
      return { ok: false, reason: "unconfigured" };
    }
    if (!z.email().safeParse(adminEmail).success) {
      return { ok: false, reason: "invalid-admin-email" };
    }

    return { ok: true, adminEmail };
  }

  async send(message: EmailMessage): Promise<boolean> {
    const apiKey = await resolvePlunkApiKey();
    if (!apiKey) {
      return false;
    }

    const response = await fetch("https://next-api.useplunk.com/v1/send", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        ...message,
        from: FROM_ADDRESS,
      }),
    });

    return response.ok;
  }
}
