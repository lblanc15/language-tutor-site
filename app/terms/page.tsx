import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Terms & Conditions | Academia de Español Rico",
  description:
    "Review the enrollment, payment, refund, and class conduct terms for Academia de Español Rico.",
  alternates: {
    canonical: "/terms",
  },
};

export default function TermsPage() {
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
            Terms &amp; Conditions
          </h1>
          <p className="mt-2 text-xs text-slate-500">
            Last updated: December 2026
          </p>

          <div className="mt-8 space-y-6 text-sm leading-relaxed text-slate-700">
            <section className="space-y-2">
              <h2 className="font-heading text-lg font-bold text-blue-950">
                1. Enrollment &amp; Slot Reservation
              </h2>
              <p>
                Submitting an enrollment request through our website does not automatically reserve a slot in a batch. Your seat is officially confirmed only after your initial payment (full payment or required down payment) has been received, verified by our admissions team, and confirmed via email.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-heading text-lg font-bold text-blue-950">
                2. Tuition &amp; Installment Payments
              </h2>
              <p>
                All payments are settled directly via the official payment channels provided on your designated payment page. If you select an installment plan:
              </p>
              <ul className="list-disc space-y-1 pl-5">
                <li>Your down payment is required to secure your slot prior to the start of the cohort.</li>
                <li>Each subsequent installment must be settled on or before its designated session deadline as stated in your acknowledgment email and payment summary.</li>
                <li>Late or missed installment payments may result in a temporary pause of access to live classes, recordings, or completion certificates until the balance is settled.</li>
              </ul>
            </section>

            <section className="space-y-2">
              <h2 className="font-heading text-lg font-bold text-blue-950">
                3. Refunds, Cancellations &amp; Transfers
              </h2>
              <p>
                Because tuition payments are made directly to Academia de Español Rico outside of automated card gateways, all refund, cancellation, or batch-transfer requests are handled directly between the student and the academy owner/admissions team.
              </p>
              <ul className="list-disc space-y-1 pl-5">
                <li>
                  To request a refund or transfer to a future batch, please email{" "}
                  <a
                    href="mailto:info@ricospanishacademy.com"
                    className="font-semibold text-red-800 underline underline-offset-2 hover:text-red-700"
                  >
                    info@ricospanishacademy.com
                  </a>{" "}
                  with your full name and payment reference number.
                </li>
                <li>
                  Approved refunds or batch credits are reviewed on a case-by-case basis before classes commence; once a cohort has started, tuition and down payments are generally non-refundable.
                </li>
              </ul>
            </section>

            <section className="space-y-2">
              <h2 className="font-heading text-lg font-bold text-blue-950">
                4. Class Recordings &amp; Learning Materials
              </h2>
              <p>
                Course modules, recorded class sessions, and practice materials provided during your enrollment are strictly for your personal educational use. Sharing, re-uploading, or redistributing class recordings or materials without written permission from Academia de Español Rico is prohibited.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-heading text-lg font-bold text-blue-950">
                5. Batch Cancellation &amp; Academy Closure
              </h2>
              <p>
                If Academia de Español Rico cancels a batch prior to its start date, enrolled students who have already submitted payment will be offered a full refund or a transfer to the next available batch. In the event that a cohort is discontinued mid-term or the academy ceases operations, affected students will receive prior notice and a prorated refund for any remaining uncompleted sessions, handled directly between the academy and the student.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-heading text-lg font-bold text-blue-950">
                6. Changes &amp; Contact
              </h2>
              <p>
                Academia de Español Rico reserves the right to update these terms or adjust class schedules when necessary, with prior notice to affected students. For questions, reach out to{" "}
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
            <Link href="/privacy" className="font-semibold text-blue-950 underline underline-offset-2 hover:text-red-800">
              Privacy Policy
            </Link>
            .
          </div>
        </article>
      </div>
    </main>
  );
}
