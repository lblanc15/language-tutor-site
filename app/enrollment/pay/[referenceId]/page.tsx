import { eq } from "drizzle-orm";
import { ArrowLeft, Mail, QrCode, Receipt, ShieldCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { enrollmentBatches, enrollmentRequests, paymentMethods } from "@/lib/db/schema";
import { formatTuitionRate } from "@/lib/utils";
import { CopyReferenceButton } from "./CopyReferenceButton";
import { PaymentQrActions } from "./PaymentQrActions";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Tuition Payment | Academia de Español Rico",
  description: "View your enrollment payment details and QR code.",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function EnrollmentPayPage({
  params,
}: {
  params: Promise<{ referenceId: string }>;
}) {
  const { referenceId } = await params;
  const parsedUuid = z.string().uuid().safeParse(referenceId);
  if (!parsedUuid.success) {
    notFound();
  }

  let enrollment: {
    uuid: string;
    fullName: string;
    schedule: string;
    tuitionPlan: string;
    tuitionRate: number;
    paymentMethod: string;
    isFullyPaid: boolean;
    batchName: string | null;
  } | undefined;
  let hasQrCode = false;
  let databaseError = false;

  try {
    const db = await getDb();
    const [row] = await db
      .select({
        uuid: enrollmentRequests.uuid,
        fullName: enrollmentRequests.fullName,
        schedule: enrollmentRequests.schedule,
        tuitionPlan: enrollmentRequests.tuitionPlan,
        tuitionRate: enrollmentRequests.tuitionRate,
        paymentMethod: enrollmentRequests.paymentMethod,
        isFullyPaid: enrollmentRequests.isFullyPaid,
        batchName: enrollmentBatches.name,
      })
      .from(enrollmentRequests)
      .leftJoin(enrollmentBatches, eq(enrollmentRequests.batchId, enrollmentBatches.id))
      .where(eq(enrollmentRequests.uuid, parsedUuid.data))
      .limit(1);

    enrollment = row;

    if (enrollment && !enrollment.isFullyPaid) {
      const [method] = await db
        .select({ qrCodeKey: paymentMethods.qrCodeKey })
        .from(paymentMethods)
        .where(eq(paymentMethods.name, enrollment.paymentMethod))
        .limit(1);
      hasQrCode = Boolean(method?.qrCodeKey);
    }
  } catch {
    databaseError = true;
  }

  if (databaseError) {
    return (
      <main className="mx-auto flex min-h-screen max-w-2xl items-center justify-center bg-[#faf8ff] px-4 py-12 font-body">
        <div className="w-full rounded-xl border border-red-200 bg-red-50 p-6 text-center text-sm text-red-800">
          Payment details are temporarily unavailable. Please try again shortly.
        </div>
      </main>
    );
  }

  if (!enrollment || enrollment.isFullyPaid) {
    notFound();
  }

  const firstName = enrollment.fullName.trim().split(/\s+/)[0] || "Student";

  return (
    <main className="min-h-screen bg-[#faf8ff] px-4 py-6 font-body text-slate-900 sm:px-6 lg:px-8 lg:py-10">
      <div className="mx-auto max-w-3xl space-y-6">
        <header className="space-y-3">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 transition-colors hover:text-red-800"
          >
            <ArrowLeft size={14} aria-hidden="true" />
            Back to home
          </Link>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-blue-950/70">
                Academia de Español Rico
              </p>
              <h1 className="mt-1 font-heading text-2xl font-bold leading-tight text-red-800 sm:text-3xl">
                Complete Your Tuition Payment
              </h1>
            </div>
            <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-3 py-1 text-xs font-semibold text-red-800">
              <ShieldCheck className="size-3.5" aria-hidden="true" />
              {enrollment.paymentMethod}
            </span>
          </div>
          <p className="text-sm text-slate-600">
            Hi <span className="font-semibold text-blue-950">{firstName}</span>, follow the steps below to settle your tuition and confirm your slot.
          </p>
        </header>

        {/* Highlighted Reference Number & Amount Due */}
        <section className="rounded-xl border border-red-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Amount Due ({enrollment.tuitionPlan})
              </p>
              <p className="mt-1 font-heading text-3xl font-bold tracking-tight text-blue-950">
                {formatTuitionRate(enrollment.tuitionRate)}
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs">
              <p className="font-semibold text-slate-500">Selected Method</p>
              <p className="mt-0.5 font-heading text-sm font-bold text-red-800">
                {enrollment.paymentMethod}
              </p>
            </div>
          </div>

          <div className="mt-5 rounded-xl border-2 border-red-200 bg-red-50/50 p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p className="text-xs font-bold uppercase tracking-wider text-red-800">
                  Your Enrollment Reference Number (Required for Verification)
                </p>
                <p className="mt-1.5 break-all font-mono text-sm font-bold text-blue-950 sm:text-base">
                  {enrollment.uuid}
                </p>
              </div>
              <CopyReferenceButton referenceId={enrollment.uuid} />
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-700">
              Keep this reference number handy—you will need to include it when replying to your acknowledgment email so our admin team can verify your payment.
            </p>
          </div>
        </section>

        {/* QR Code & Summary Grid */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
          <section className="rounded-xl border border-slate-300 bg-white p-5 shadow-sm sm:p-6">
            <div className="flex items-center gap-2 border-b border-slate-200 pb-3.5">
              <QrCode className="size-4 text-red-800" aria-hidden="true" />
              <h2 className="font-heading text-base font-bold text-blue-950">
                1. Scan &amp; Pay via {enrollment.paymentMethod}
              </h2>
            </div>

            {hasQrCode ? (
              <div className="mt-5 flex flex-col items-center text-center">
                <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-xs">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={`/api/enrollment/pay/${enrollment.uuid}/qr`}
                    alt={`${enrollment.paymentMethod} payment QR code`}
                    className="size-60 object-contain sm:size-64"
                  />
                </div>
                <PaymentQrActions
                  referenceId={enrollment.uuid}
                  paymentMethod={enrollment.paymentMethod}
                />
                <p className="mt-4 max-w-sm text-xs leading-relaxed text-slate-600">
                  Scan this QR code using your <span className="font-semibold text-slate-800">{enrollment.paymentMethod}</span> app, or download/view full to upload from your gallery.
                </p>
              </div>
            ) : (
              <div className="mt-5 rounded-lg border border-dashed border-slate-300 bg-slate-50 px-4 py-6 text-center">
                <p className="text-sm font-medium text-slate-700">
                  No QR code is currently available for {enrollment.paymentMethod}.
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Please reply to your acknowledgment email for payment instructions.
                </p>
              </div>
            )}
          </section>

          <div className="space-y-6">
            <section className="rounded-xl border border-slate-300 bg-white p-5 shadow-sm sm:p-6">
              <div className="flex items-center gap-2 border-b border-slate-200 pb-3.5">
                <Receipt className="size-4 text-red-800" aria-hidden="true" />
                <h2 className="font-heading text-base font-bold text-blue-950">
                  Enrollment Summary
                </h2>
              </div>

              <dl className="mt-4 space-y-3.5">
                {enrollment.batchName && (
                  <div>
                    <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Enrollment Batch
                    </dt>
                    <dd className="mt-0.5 text-sm font-semibold text-slate-800">{enrollment.batchName}</dd>
                  </div>
                )}
                <div>
                  <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Class Schedule
                  </dt>
                  <dd className="mt-0.5 text-sm font-medium text-slate-800">{enrollment.schedule}</dd>
                </div>
                <div>
                  <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Tuition Plan
                  </dt>
                  <dd className="mt-0.5 text-sm font-medium text-slate-800">{enrollment.tuitionPlan}</dd>
                </div>
              </dl>
            </section>

            <section className="rounded-xl border border-blue-200 bg-blue-50/70 p-5 shadow-xs sm:p-6">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-white text-blue-950 shadow-xs">
                  <Mail className="size-4" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="font-heading text-sm font-bold text-blue-950">
                    2. Send Your Receipt
                  </h2>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-700">
                    Reply to your <span className="font-semibold text-blue-950">enrollment acknowledgment email</span> with:
                  </p>
                  <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-slate-700">
                    <li>A screenshot of your payment receipt</li>
                    <li>Your <span className="font-semibold text-red-800">Enrollment Reference Number</span> shown above</li>
                  </ul>
                </div>
              </div>
            </section>
          </div>
        </div>
      </div>
    </main>
  );
}
