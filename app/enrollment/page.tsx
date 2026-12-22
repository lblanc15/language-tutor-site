import { ArrowLeft, CalendarClock } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { EnrollmentRegistrationForm } from "@/app/components/client/forms/EnrollmentRegistrationForm";
import { getDb } from "@/lib/db";
import { getAcceptingEnrollments } from "@/lib/enrollment/slots";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Enrollment | Academia de Español Rico",
  description:
    "Register for online Spanish classes at Academia de Español Rico. Choose your schedule, tuition plan, and proficiency level.",
  alternates: {
    canonical: "/enrollment",
  },
  openGraph: {
    url: "/enrollment",
  },
};

export default async function EnrollmentPage() {
  let acceptingEnrollments = true;
  try {
    const db = await getDb();
    acceptingEnrollments = await getAcceptingEnrollments(db);
  } catch {
    acceptingEnrollments = true;
  }

  if (!acceptingEnrollments) {
    return (
      <main className="mx-auto flex min-h-screen max-w-xl items-center justify-center bg-[#faf8ff] px-4 py-12 font-body text-slate-900">
        <div className="w-full rounded-xl border border-slate-200 bg-white p-6 text-center shadow-sm sm:p-8">
          <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-red-50 text-red-800">
            <CalendarClock className="size-6" aria-hidden="true" />
          </span>
          <h1 className="mt-4 font-heading text-2xl font-bold text-blue-950">
            Enrollment Is Currently Closed
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            We are not accepting new enrollment requests right now while preparing our upcoming cohort. Please check back soon or reach out via our contact form if you have questions.
          </p>
          <div className="mt-6">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-lg bg-red-800 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-red-700"
            >
              <ArrowLeft size={14} aria-hidden="true" />
              Back to home
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return <EnrollmentRegistrationForm />;
}
