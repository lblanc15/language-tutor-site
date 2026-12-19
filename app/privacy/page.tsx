import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Privacy Policy | Academia de Español Rico",
  description:
    "Learn how Academia de Español Rico collects, uses, stores, and protects your personal information.",
  alternates: {
    canonical: "/privacy",
  },
};

export default function PrivacyPolicyPage() {
  return (
    <main className="min-h-screen bg-[#faf8ff] px-4 py-8 font-body text-slate-800 sm:px-6 lg:px-8 lg:py-12">
      <div className="mx-auto max-w-3xl">
        <Link
          href="/"
          className="mb-6 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 transition-colors hover:text-red-800"
        >
          <ArrowLeft size={14} aria-hidden="true" />
          Back to home
        </Link>

        <article className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm sm:p-10">
          <p className="text-xs font-bold uppercase tracking-wider text-red-800">
            Academia de Español Rico
          </p>
          <h1 className="mt-1 font-heading text-3xl font-bold text-blue-950">
            Privacy Policy
          </h1>
          <p className="mt-2 text-xs text-slate-500">
            Last updated: December 2026
          </p>

          <div className="mt-8 space-y-6 text-sm leading-relaxed text-slate-700">
            <section className="space-y-2">
              <h2 className="font-heading text-lg font-bold text-blue-950">
                1. Information We Collect
              </h2>
              <p>
                When you submit a contact inquiry or enrollment request with Academia de Español Rico (AER), we collect the personal details you provide, which may include:
              </p>
              <ul className="list-disc space-y-1 pl-5">
                <li>Full name, email address, mobile number, and Viber/WhatsApp number.</li>
                <li>Location details (country, province/state, and city/municipality).</li>
                <li>Facebook profile name or link for student coordination.</li>
                <li>Academic or employment status, Spanish proficiency level, and learning goals.</li>
                <li>Selected class schedule, tuition plan, payment method, and payment reference/receipt details.</li>
              </ul>
            </section>

            <section className="space-y-2">
              <h2 className="font-heading text-lg font-bold text-blue-950">
                2. How We Use Your Information
              </h2>
              <p>We use your information strictly to:</p>
              <ul className="list-disc space-y-1 pl-5">
                <li>Process your enrollment request, assign you to a cohort, and coordinate class schedules.</li>
                <li>Send registration acknowledgments, payment instructions, and official enrollment confirmations.</li>
                <li>Verify tuition payments and maintain accurate installment balances.</li>
                <li>Respond to your inquiries and provide student support.</li>
              </ul>
            </section>

            <section className="space-y-2">
              <h2 className="font-heading text-lg font-bold text-blue-950">
                3. Data Sharing &amp; Service Providers
              </h2>
              <p>
                We do not sell, rent, or trade your personal information. Your data is only processed by trusted third-party infrastructure providers necessary to operate our website, protect against spam and abuse, and deliver transactional emails (such as cloud hosting, database, security, and email delivery services), as well as authorized AER administrators.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-heading text-lg font-bold text-blue-950">
                4. Data Retention
              </h2>
              <p>
                We retain personal data only for as long as needed to fulfill the purposes outlined in this policy:
              </p>
              <ul className="list-disc space-y-1 pl-5">
                <li>
                  <strong>Enrolled students:</strong> Enrollment and payment verification records are kept for the duration of your course and up to <strong>2 years</strong> after completion for certificate verification and administrative recordkeeping.
                </li>
                <li>
                  <strong>Incomplete or unpaid requests:</strong> Unconfirmed enrollment requests are retained for up to <strong>90 days</strong> after the batch enrollment period before being archived or deleted.
                </li>
                <li>
                  <strong>Contact inquiries:</strong> Messages submitted through the contact form are kept for up to <strong>1 year</strong> for support follow-up.
                </li>
              </ul>
              <p className="pt-1">
                <strong>Academy Closure or Transfer:</strong> If Academia de Español Rico ceases operations, we will provide advance notice to active students and securely delete or anonymize stored personal data once pending administrative obligations are resolved. If the academy is transferred to a new operator, students will be notified beforehand and may request deletion of their records prior to any transfer.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-heading text-lg font-bold text-blue-950">
                5. Your Rights &amp; Contact
              </h2>
              <p>
                In accordance with applicable data privacy laws (including the Philippine Data Privacy Act of 2012 / RA 10173), you have the right to access, correct, or request the deletion of your personal data. To make a request or ask questions about this policy, email us at{" "}
                <a
                  href="mailto:info@ricospanishacademy.com"
                  className="font-semibold text-red-800 underline underline-offset-2 hover:text-red-700"
                >
                  info@ricospanishacademy.com
                </a>
                .
              </p>
            </section>
          </div>

          <div className="mt-8 border-t border-slate-200 pt-5 text-xs text-slate-500">
            See also our{" "}
            <Link href="/terms" className="font-semibold text-blue-950 underline underline-offset-2 hover:text-red-800">
              Terms &amp; Conditions
            </Link>
            .
          </div>
        </article>
      </div>
    </main>
  );
}
