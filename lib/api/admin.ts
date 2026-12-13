import "server-only";

import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import type { z } from "zod";

export async function requireAdmin() {
  const { has } = await auth();
  if (!has({ role: "org:admin" })) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }
  return null;
}

export async function parseJsonBody<TSchema extends z.ZodTypeAny>(
  request: Request,
  schema: TSchema,
  invalidMessage?: string,
): Promise<
  | { success: true; data: z.output<TSchema> }
  | { success: false; response: NextResponse }
> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return {
      success: false,
      response: NextResponse.json({ error: "Invalid request body." }, { status: 400 }),
    };
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return {
      success: false,
      response: NextResponse.json(
        { error: invalidMessage ?? parsed.error.issues[0]?.message ?? "Invalid request details." },
        { status: 400 },
      ),
    };
  }

  return { success: true, data: parsed.data };
}

export async function requireAdminJson<TSchema extends z.ZodTypeAny>(
  request: Request,
  schema: TSchema,
  invalidMessage?: string,
): Promise<
  | { success: true; data: z.output<TSchema> }
  | { success: false; response: NextResponse }
> {
  const authError = await requireAdmin();
  if (authError) {
    return { success: false, response: authError };
  }

  return parseJsonBody(request, schema, invalidMessage);
}
