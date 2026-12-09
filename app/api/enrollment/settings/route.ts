import { NextResponse } from "next/server";
import { getActiveEnrollmentSettings } from "@/lib/settings/enrollment";

export async function GET() {
  try {
    return NextResponse.json(await getActiveEnrollmentSettings());
  } catch {
    return NextResponse.json(
      { error: "Enrollment settings could not be loaded." },
      { status: 503 },
    );
  }
}
