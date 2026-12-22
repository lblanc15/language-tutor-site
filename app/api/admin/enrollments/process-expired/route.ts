import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api/admin";
import { getDb } from "@/lib/db";
import { expireOverduePaymentLinks } from "@/lib/enrollment/slots";

export async function POST(request: Request) {
  const authError = await requireAdmin();
  if (authError) return authError;

  try {
    const db = await getDb();
    const result = await expireOverduePaymentLinks(db, request.url);
    return NextResponse.json({ success: true, expiredCount: result.expiredCount });
  } catch (error) {
    console.error("Unable to process expired payment links:", error);
    return NextResponse.json(
      { error: "Unable to process expired payment links." },
      { status: 500 },
    );
  }
}
