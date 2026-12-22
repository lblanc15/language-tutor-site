import { and, asc, eq } from "drizzle-orm";
import { ArrowLeft, Clock, Mail, QrCode, Receipt, ShieldCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { getDb } from "@/lib/db";
import {
  enrollmentBatches,
  enrollmentPaymentLinks,
  enrollmentRequests,
  enrollmentTuitionPlans,
  paymentMethodQrs,
  paymentMethods,
} from "@/lib/db/schema";
import {
  computeInstallmentAmounts,
  getExpectedPaymentStageKeys,
  hasUnpaidPreviousStage,
  parseInstallmentDueSessions,
} from "@/lib/enrollment/payment-links";
import {
  expireOverduePaymentLinks,
  formatDeadlinePht,
  isPaymentLinkExpired,
} from "@/lib/enrollment/slots";
import { formatTuitionRate } from "@/lib/utils";
import { CopyReferenceButton } from "./CopyReferenceButton";
import { PaymentDeadlineBanner } from "./PaymentDeadlineBanner";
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

type DisplayQr = {
  id?: number;
  label: string;
  amount: number | null;
  src: string;
};

type InstallmentHistoryItem = {
  key: string;
  label: string;
  amount: number;
  dueSession: number | null;
  isPaid: boolean;
  paidAt: Date | null;
  isCurrent: boolean;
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
    id: number;
    uuid: string;
    fullName: string;
    schedule: string;
    tuitionPlan: string;
    tuitionRate: number;
    paymentMethod: string;
    slotStatus: "HELD" | "WAITLISTED" | "CONFIRMED" | "EXPIRED" | "RELEASED";
    isFullyPaid: boolean;
    batchName: string | null;
  } | undefined;
  let stageLabel: string | null = null;
  let amountDue = 0;
  let activeReferenceId = parsedUuid.data;
  let isLinkPaid = false;
  let isExpired = false;
  let deadlineText: string | null = null;
  let expiresAtIso: string | null = null;
  const displayQrs: DisplayQr[] = [];
  let installmentHistory: InstallmentHistoryItem[] = [];
  let totalPaid = 0;
  let remainingBalance = 0;
  let databaseError = false;

  try {
    const db = await getDb();
    const [paymentLink] = await db
      .select()
      .from(enrollmentPaymentLinks)
      .where(eq(enrollmentPaymentLinks.referenceId, parsedUuid.data))
      .limit(1);

    const [row] = paymentLink
      ? await db
          .select({
            id: enrollmentRequests.id,
            uuid: enrollmentRequests.uuid,
            fullName: enrollmentRequests.fullName,
            schedule: enrollmentRequests.schedule,
            tuitionPlan: enrollmentRequests.tuitionPlan,
            tuitionRate: enrollmentRequests.tuitionRate,
            paymentMethod: enrollmentRequests.paymentMethod,
            slotStatus: enrollmentRequests.slotStatus,
            isFullyPaid: enrollmentRequests.isFullyPaid,
            batchName: enrollmentBatches.name,
          })
          .from(enrollmentRequests)
          .leftJoin(enrollmentBatches, eq(enrollmentRequests.batchId, enrollmentBatches.id))
          .where(eq(enrollmentRequests.id, paymentLink.enrollmentRequestId))
          .limit(1)
      : await db
          .select({
            id: enrollmentRequests.id,
            uuid: enrollmentRequests.uuid,
            fullName: enrollmentRequests.fullName,
            schedule: enrollmentRequests.schedule,
            tuitionPlan: enrollmentRequests.tuitionPlan,
            tuitionRate: enrollmentRequests.tuitionRate,
            paymentMethod: enrollmentRequests.paymentMethod,
            slotStatus: enrollmentRequests.slotStatus,
            isFullyPaid: enrollmentRequests.isFullyPaid,
            batchName: enrollmentBatches.name,
          })
          .from(enrollmentRequests)
          .leftJoin(enrollmentBatches, eq(enrollmentRequests.batchId, enrollmentBatches.id))
          .where(eq(enrollmentRequests.uuid, parsedUuid.data))
          .limit(1);

    enrollment = row;
    isLinkPaid = Boolean(paymentLink?.isPaid);
    if (
      enrollment
      && !enrollment.isFullyPaid
      && !isLinkPaid
      && (
        enrollment.slotStatus === "EXPIRED"
        || enrollment.slotStatus === "RELEASED"
        || (paymentLink && isPaymentLinkExpired(paymentLink))
      )
    ) {
      isExpired = true;
      if (paymentLink && !paymentLink.expiredAt) {
        try {
          await expireOverduePaymentLinks(db, process.env.NEXT_PUBLIC_SITE_URL || "https://www.ricospanishacademy.com");
        } catch (expiryError) {
          console.error("Lazy expiry check failed on pay page:", expiryError);
        }
      }
    }

    if (paymentLink?.expiresAt) {
      deadlineText = formatDeadlinePht(paymentLink.expiresAt);
      expiresAtIso = paymentLink.expiresAt.toISOString();
    }

    if (enrollment && !enrollment.isFullyPaid && !isLinkPaid && !isExpired) {
      const [method] = await db
        .select({
          id: paymentMethods.id,
          qrCodeKey: paymentMethods.qrCodeKey,
        })
        .from(paymentMethods)
        .where(eq(paymentMethods.name, enrollment.paymentMethod))
        .limit(1);

      const [plan] = await db
        .select({
          id: enrollmentTuitionPlans.id,
          numberOfPayments: enrollmentTuitionPlans.numberOfPayments,
          downPayment: enrollmentTuitionPlans.downPayment,
          installmentDueSessions: enrollmentTuitionPlans.installmentDueSessions,
        })
        .from(enrollmentTuitionPlans)
        .where(eq(enrollmentTuitionPlans.name, enrollment.tuitionPlan))
        .limit(1);

      const allLinks = await db
        .select({
          kind: enrollmentPaymentLinks.kind,
          sequence: enrollmentPaymentLinks.sequence,
          amount: enrollmentPaymentLinks.amount,
          isPaid: enrollmentPaymentLinks.isPaid,
          paidAt: enrollmentPaymentLinks.paidAt,
        })
        .from(enrollmentPaymentLinks)
        .where(eq(enrollmentPaymentLinks.enrollmentRequestId, enrollment.id));

      const totalPayments = plan?.numberOfPayments ?? 1;
      if (totalPayments > 1) {
        const downPaymentAmount = plan?.downPayment ?? 0;
        const dueSessions = parseInstallmentDueSessions(plan?.installmentDueSessions, totalPayments);
        const installmentAmounts = computeInstallmentAmounts(enrollment.tuitionRate, downPaymentAmount, totalPayments);
        const linkByKey = new Map(allLinks.map((item) => [`${item.kind}-${item.sequence}`, item]));

        const dpLink = linkByKey.get("down_payment-1");
        const historyItems: InstallmentHistoryItem[] = [
          {
            key: "down_payment-1",
            label: "Down Payment",
            amount: dpLink && dpLink.amount > 0 ? dpLink.amount : downPaymentAmount,
            dueSession: null,
            isPaid: Boolean(dpLink?.isPaid),
            paidAt: dpLink?.paidAt ?? null,
            isCurrent: Boolean(paymentLink && paymentLink.kind === "down_payment" && paymentLink.sequence === 1),
          },
        ];

        for (let seq = 1; seq <= totalPayments; seq += 1) {
          const itemLink = linkByKey.get(`installment-${seq}`);
          historyItems.push({
            key: `installment-${seq}`,
            label: `Payment ${seq} of ${totalPayments}`,
            amount: itemLink && itemLink.amount > 0 ? itemLink.amount : (installmentAmounts[seq - 1] ?? 0),
            dueSession: dueSessions[seq - 1] ?? null,
            isPaid: Boolean(itemLink?.isPaid),
            paidAt: itemLink?.paidAt ?? null,
            isCurrent: Boolean(paymentLink && paymentLink.kind === "installment" && paymentLink.sequence === seq),
          });
        }

        installmentHistory = historyItems;
        totalPaid = historyItems.filter((item) => item.isPaid).reduce((sum, item) => sum + item.amount, 0);
        remainingBalance = Math.max(0, enrollment.tuitionRate - totalPaid);
      }

      if (paymentLink) {
        const expectedKeys = getExpectedPaymentStageKeys(totalPayments);
        if (hasUnpaidPreviousStage(expectedKeys, allLinks, paymentLink.kind, paymentLink.sequence)) {
          notFound();
        }

        activeReferenceId = paymentLink.referenceId;
        stageLabel = paymentLink.kind === "down_payment"
          ? "Down Payment"
          : totalPayments <= 1
            ? "Full Payment"
            : `Payment ${paymentLink.sequence} of ${totalPayments}`;
        amountDue = paymentLink.amount;

        if (method && plan) {
          const [qr] = await db
            .select()
            .from(paymentMethodQrs)
            .where(
              and(
                eq(paymentMethodQrs.paymentMethodId, method.id),
                eq(paymentMethodQrs.tuitionPlanId, plan.id),
                eq(paymentMethodQrs.kind, paymentLink.kind),
                eq(paymentMethodQrs.sequence, paymentLink.sequence),
              ),
            )
            .limit(1);

          if (qr) {
            amountDue = qr.amount > 0 ? qr.amount : paymentLink.amount;
            displayQrs.push({
              id: qr.id,
              label: stageLabel,
              amount: amountDue,
              src: `/api/enrollment/pay/${activeReferenceId}/qr`,
            });
          } else if (method.qrCodeKey) {
            displayQrs.push({
              label: stageLabel,
              amount: amountDue,
              src: `/api/enrollment/pay/${activeReferenceId}/qr`,
            });
          }
        }
      } else {
        amountDue = enrollment.tuitionRate;
        if (method) {
          const qrRows = await db
            .select()
            .from(paymentMethodQrs)
            .where(eq(paymentMethodQrs.paymentMethodId, method.id))
            .orderBy(asc(paymentMethodQrs.sequence), asc(paymentMethodQrs.id));

          const isInstallmentPlan = (plan?.numberOfPayments ?? 1) > 1;
          const dpQr = isInstallmentPlan && plan
            ? qrRows.find((qr) => qr.kind === "down_payment" && qr.tuitionPlanId === plan.id)
            : undefined;
          const planQrs = plan
            ? qrRows.filter((qr) => qr.kind === "installment" && qr.tuitionPlanId === plan.id)
            : [];

          if (dpQr) {
            displayQrs.push({
              id: dpQr.id,
              label: "Down Payment",
              amount: dpQr.amount,
              src: `/api/enrollment/pay/${enrollment.uuid}/qr?qrId=${dpQr.id}`,
            });
          }

          const totalInstallments = plan?.numberOfPayments ?? planQrs.length;
          for (const qr of planQrs) {
            displayQrs.push({
              id: qr.id,
              label: isInstallmentPlan
                ? `Payment ${qr.sequence} of ${totalInstallments}`
                : "Full Payment",
              amount: qr.amount,
              src: `/api/enrollment/pay/${enrollment.uuid}/qr?qrId=${qr.id}`,
            });
          }

          if (displayQrs.length === 0 && method.qrCodeKey) {
            displayQrs.push({
              label: "Tuition Payment",
              amount: enrollment.tuitionRate,
              src: `/api/enrollment/pay/${enrollment.uuid}/qr`,
            });
          }
        }
      }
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

  if (!enrollment || enrollment.isFullyPaid || isLinkPaid) {
    notFound();
  }

  if (isExpired) {
    return (
      <main className="mx-auto flex min-h-screen max-w-xl items-center justify-center bg-[#faf8ff] px-4 py-12 font-body text-slate-900">
        <div className="w-full rounded-xl border border-red-200 bg-white p-6 text-center shadow-sm sm:p-8">
          <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-red-50 text-red-800">
            <Clock className="size-6" aria-hidden="true" />
          </span>
          <h1 className="mt-4 font-heading text-2xl font-bold text-blue-950">
            Payment Window Expired
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            The payment deadline for this reservation has passed and your slot has been released. If you are still interested in joining{" "}
            <span className="font-semibold text-blue-950">{enrollment.schedule}</span>, please reply to your enrollment email or contact our admissions team to request a reissued slot (subject to availability).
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
                {stageLabel ? `Complete Your ${stageLabel}` : "Complete Your Tuition Payment"}
              </h1>
            </div>
            <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-3 py-1 text-xs font-semibold text-red-800">
              <ShieldCheck className="size-3.5" aria-hidden="true" />
              {enrollment.paymentMethod}
            </span>
          </div>
          <p className="text-sm text-slate-600">
            Hi <span className="font-semibold text-blue-950">{firstName}</span>, follow the steps below to settle your {stageLabel ? stageLabel.toLowerCase() : "tuition"} and confirm your slot.
          </p>
          {deadlineText && expiresAtIso && (
            <PaymentDeadlineBanner
              expiresAtIso={expiresAtIso}
              deadlineText={deadlineText}
            />
          )}
        </header>

        {/* Highlighted Reference Number & Amount Due */}
        <section className="rounded-xl border border-red-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                {stageLabel ? `${stageLabel} Due` : `Total Tuition (${enrollment.tuitionPlan})`}
              </p>
              <p className="mt-1 font-heading text-3xl font-bold tracking-tight text-blue-950">
                {formatTuitionRate(amountDue)}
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
                  Your Payment Reference Number (Required for Verification)
                </p>
                <p className="mt-1.5 break-all font-mono text-sm font-bold text-blue-950 sm:text-base">
                  {activeReferenceId}
                </p>
              </div>
              <CopyReferenceButton referenceId={activeReferenceId} />
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-700">
              Keep this reference number handy—you will need to include it when replying to your acknowledgment email so our admin team can verify your payment.
            </p>
          </div>
        </section>

        {/* QR Codes & Summary Grid */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)]">
          <section className="rounded-xl border border-slate-300 bg-white p-5 shadow-sm sm:p-6">
            <div className="flex items-center gap-2 border-b border-slate-200 pb-3.5">
              <QrCode className="size-4 text-red-800" aria-hidden="true" />
              <h2 className="font-heading text-base font-bold text-blue-950">
                1. Scan &amp; Pay via {enrollment.paymentMethod}
              </h2>
            </div>

            {displayQrs.length > 0 ? (
              <div className="mt-5 space-y-5">
                {displayQrs.map((qr, index) => (
                  <div
                    key={qr.id ?? index}
                    className="flex flex-col items-center rounded-xl border border-slate-200 bg-slate-50/50 p-4 text-center"
                  >
                    <div className="mb-3 flex flex-wrap items-center justify-center gap-2">
                      <span className="font-heading text-sm font-bold text-blue-950">
                        {qr.label}
                      </span>
                      {qr.amount !== null && qr.amount > 0 && (
                        <span className="rounded-full border border-red-200 bg-red-50 px-2.5 py-0.5 text-xs font-bold text-red-800">
                          {formatTuitionRate(qr.amount)}
                        </span>
                      )}
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-xs">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={qr.src}
                        alt={`${enrollment.paymentMethod} ${qr.label} QR code`}
                        className="size-56 object-contain sm:size-60"
                      />
                    </div>
                    <PaymentQrActions
                      referenceId={activeReferenceId}
                      paymentMethod={enrollment.paymentMethod}
                      qrId={stageLabel ? undefined : qr.id}
                      label={qr.label}
                    />
                  </div>
                ))}
                <p className="text-center text-xs leading-relaxed text-slate-600">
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
                  <dd className="mt-0.5 text-sm font-medium text-slate-800">
                    {enrollment.tuitionPlan} ({formatTuitionRate(enrollment.tuitionRate)})
                  </dd>
                </div>
              </dl>

              {installmentHistory.length > 0 && (
                <div className="mt-4 border-t border-slate-200 pt-4">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Installment Payment History
                  </p>
                  <ul className="mt-2.5 space-y-2">
                    {installmentHistory.map((item) => (
                      <li
                        key={item.key}
                        className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs ${
                          item.isCurrent
                            ? "border-red-200 bg-red-50/60"
                            : item.isPaid
                              ? "border-emerald-200 bg-emerald-50/40"
                              : "border-slate-200 bg-slate-50/50"
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-800">{item.label}</p>
                          <p className="text-[11px] text-slate-500">
                            {item.isPaid
                              ? item.paidAt
                                ? `Paid ${new Date(item.paidAt).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}`
                                : "Paid"
                              : item.dueSession !== null
                                ? `Due on or before Session ${item.dueSession}`
                                : item.isCurrent
                                  ? "Current payment due"
                                  : "Upcoming"}
                          </p>
                        </div>
                        <div className="shrink-0 text-right">
                          <p className="font-semibold text-blue-950">
                            {formatTuitionRate(item.amount)}
                          </p>
                          <span
                            className={`inline-block rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${
                              item.isPaid
                                ? "bg-emerald-100 text-emerald-800"
                                : item.isCurrent
                                  ? "bg-red-100 text-red-800"
                                  : "bg-slate-200/80 text-slate-600"
                            }`}
                          >
                            {item.isPaid ? "Paid" : item.isCurrent ? "Due Now" : "Pending"}
                          </span>
                        </div>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-3 space-y-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs">
                    <div className="flex items-center justify-between text-slate-600">
                      <span>Total Paid</span>
                      <span className="font-semibold text-emerald-700">{formatTuitionRate(totalPaid)}</span>
                    </div>
                    <div className="flex items-center justify-between border-t border-slate-200 pt-1.5 text-blue-950">
                      <span className="font-semibold">Remaining Balance</span>
                      <span className="font-heading text-sm font-bold text-red-800">
                        {formatTuitionRate(remainingBalance)}
                      </span>
                    </div>
                  </div>
                </div>
              )}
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
                    Reply to your <span className="font-semibold text-blue-950">enrollment email</span> with:
                  </p>
                  <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-slate-700">
                    <li>A screenshot of your payment receipt</li>
                    <li>Your <span className="font-semibold text-red-800">Payment Reference Number</span> shown above</li>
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
