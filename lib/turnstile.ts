import "server-only";

import { getCloudflareContext } from "@opennextjs/cloudflare";
import { NextResponse } from "next/server";

const TURNSTILE_VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

type TurnstileVerifyResponse = {
  success: boolean;
  "error-codes"?: string[];
};

/**
 * Verifies a Cloudflare Turnstile token against Cloudflare's siteverify endpoint.
 * Returns null when valid (or skipped in local dev without a secret key), or a NextResponse error.
 */
export async function requireTurnstileVerification(
  request: Request,
  token: string | undefined,
): Promise<NextResponse | null> {
  let secretKey: string | undefined;

  try {
    const { env } = await getCloudflareContext({ async: true });
    const envRecord = env as unknown as Record<string, string | undefined>;
    secretKey = envRecord.TURNSTILE_SECRET_KEY || process.env.TURNSTILE_SECRET_KEY;
  } catch {
    secretKey = process.env.TURNSTILE_SECRET_KEY;
  }

  const trimmedSecret = secretKey?.trim().replace(/^["']|["']$/g, "");
  if (!trimmedSecret) {
    if (process.env.NODE_ENV === "development") {
      return null;
    }
    return NextResponse.json(
      { error: "Verification service is not configured." },
      { status: 503 },
    );
  }

  const trimmedToken = token?.trim();
  if (!trimmedToken) {
    return NextResponse.json(
      { error: "Please complete the verification check before submitting." },
      { status: 400 },
    );
  }

  const remoteIp =
    request.headers.get("CF-Connecting-IP") ||
    request.headers.get("X-Forwarded-For")?.split(",")[0]?.trim() ||
    undefined;

  const body = new URLSearchParams({
    secret: trimmedSecret,
    response: trimmedToken,
  });
  if (remoteIp) {
    body.set("remoteip", remoteIp);
  }

  try {
    const response = await fetch(TURNSTILE_VERIFY_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body,
    });

    if (!response.ok) {
      return NextResponse.json(
        { error: "Could not verify your submission. Please try again." },
        { status: 503 },
      );
    }

    const result = (await response.json()) as TurnstileVerifyResponse;
    if (!result.success) {
      return NextResponse.json(
        { error: "Verification failed. Please complete the check and try again." },
        { status: 400 },
      );
    }

    return null;
  } catch {
    return NextResponse.json(
      { error: "Could not reach the verification service. Please try again." },
      { status: 503 },
    );
  }
}
