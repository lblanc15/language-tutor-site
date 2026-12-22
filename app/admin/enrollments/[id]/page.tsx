import { asc, eq } from "drizzle-orm";
import {
  ArrowLeft,
  Check,
  Clock,
  Languages,
  MessageSquare,
  Receipt,
  User,
} from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { computeInstallmentAmounts, parseInstallmentDueSessions } from "@/lib/enrollment/payment-links";
import { formatDeadlinePht } from "@/lib/enrollment/slots";
import {
  enrollmentBatches,
  enrollmentPaymentLinks,
  enrollmentRequests,
  enrollmentTuitionPlans,
  type EnrollmentSlotStatus,
} from "@/lib/db/schema";
import { formatTuitionRate } from "@/lib/utils";
import { AdminBusyProvider } from "../../_components/AdminBusyContext";
import {
  ADMIN_CARD_CLASS,
  ADMIN_ERROR_BANNER_CLASS,
} from "../../_components/AdminUI";
import { getFacebookHref, getNameInitials } from "../helpers";
import { SLOT_STATUS_META } from "../slot-meta";
import { EnrollmentCohortButton } from "./EnrollmentCohortButton";
import { EnrollmentPaymentStatusButton } from "./EnrollmentPaymentStatusButton";
import { EnrollmentSlotActions } from "./EnrollmentSlotActions";
import {
  EnrollmentPaymentStagesCard,
  type PaymentStageItem,
} from "./EnrollmentPaymentStagesCard";

const statusMeta = {
  NEW: {
    label: "Pending",
    pillClass: "border-red-200 bg-red-50 text-red-800",
    dotClass: "bg-red-700",
  },
  CONTACTED: {
    label: "Contacted",
    pillClass: "border-blue-200 bg-blue-50 text-blue-950",
    dotClass: "bg-blue-900",
  },
  ENROLLED: {
    label: "Enrolled",
    pillClass: "border-emerald-200 bg-emerald-50 text-emerald-800",
    dotClass: "bg-emerald-600",
  },
  ARCHIVED: {
    label: "Archived",
    pillClass: "border-slate-200 bg-slate-100 text-slate-600",
    dotClass: "bg-slate-400",
  },
} as const;

function DetailItem({
  label,
  value,
  className = "",
}: {
  label: string;
  value: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
        {label}
      </dt>
      <dd className="mt-1 text-sm font-medium text-slate-800">{value}</dd>
    </div>
  );
}

function getSituationSummary(request: {
  currentStatus: "student" | "working" | "others";
  course: string | null;
  occupation: string | null;
  otherStatusDetails: string | null;
}) {
  if (request.currentStatus === "student") {
    return request.course ? `Student — ${request.course}` : "Student";
  }
  if (request.currentStatus === "working") {
    return request.occupation ? `Working — ${request.occupation}` : "Working";
  }
  return request.otherStatusDetails ?? "Others";
}

export default async function EnrollmentRequestDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const parsedUuid = z.string().uuid().safeParse(id);
  if (!parsedUuid.success) {
    notFound();
  }

  let request: {
    id: number;
    uuid: string;
    createdAt: Date;
    fullName: string;
    email: string;
    mobile: string;
    viberWhatsapp: string | null;
    country: string;
    province: string;
    cityMunicipality: string;
    facebook: string;
    currentStatus: "student" | "working" | "others";
    otherStatusDetails: string | null;
    occupation: string | null;
    course: string | null;
    proficiency: string;
    learningGoal: string;
    studiedSpanish: boolean;
    studyDetails: string | null;
    schedule: string;
    tuitionPlan: string;
    tuitionRate: number;
    paymentMethod: string;
    leadSource: string;
    contactMethod: string;
    notes: string | null;
    status: keyof typeof statusMeta;
    slotStatus: EnrollmentSlotStatus;
    isFullyPaid: boolean;
    paidVerifiedAt: Date | null;
    batchName: string | null;
  } | undefined;
  let activeDeadlineText: string | null = null;
  const paymentStages: PaymentStageItem[] = [];
  let databaseError = false;

  try {
    const db = await getDb();
    const [row] = await db
      .select({
        id: enrollmentRequests.id,
        uuid: enrollmentRequests.uuid,
        createdAt: enrollmentRequests.createdAt,
        fullName: enrollmentRequests.fullName,
        email: enrollmentRequests.email,
        mobile: enrollmentRequests.mobile,
        viberWhatsapp: enrollmentRequests.viberWhatsapp,
        country: enrollmentRequests.country,
        province: enrollmentRequests.province,
        cityMunicipality: enrollmentRequests.cityMunicipality,
        facebook: enrollmentRequests.facebook,
        currentStatus: enrollmentRequests.currentStatus,
        otherStatusDetails: enrollmentRequests.otherStatusDetails,
        occupation: enrollmentRequests.occupation,
        course: enrollmentRequests.course,
        proficiency: enrollmentRequests.proficiency,
        learningGoal: enrollmentRequests.learningGoal,
        studiedSpanish: enrollmentRequests.studiedSpanish,
        studyDetails: enrollmentRequests.studyDetails,
        schedule: enrollmentRequests.schedule,
        tuitionPlan: enrollmentRequests.tuitionPlan,
        tuitionRate: enrollmentRequests.tuitionRate,
        paymentMethod: enrollmentRequests.paymentMethod,
        leadSource: enrollmentRequests.leadSource,
        contactMethod: enrollmentRequests.contactMethod,
        notes: enrollmentRequests.notes,
        status: enrollmentRequests.status,
        slotStatus: enrollmentRequests.slotStatus,
        isFullyPaid: enrollmentRequests.isFullyPaid,
        paidVerifiedAt: enrollmentRequests.paidVerifiedAt,
        batchName: enrollmentBatches.name,
      })
      .from(enrollmentRequests)
      .leftJoin(enrollmentBatches, eq(enrollmentRequests.batchId, enrollmentBatches.id))
      .where(eq(enrollmentRequests.uuid, parsedUuid.data))
      .limit(1);

    request = row;

    if (row) {
      const [planRows, linkRows] = await Promise.all([
        db
          .select({
            numberOfPayments: enrollmentTuitionPlans.numberOfPayments,
            downPayment: enrollmentTuitionPlans.downPayment,
            installmentDueSessions: enrollmentTuitionPlans.installmentDueSessions,
          })
          .from(enrollmentTuitionPlans)
          .where(eq(enrollmentTuitionPlans.name, row.tuitionPlan))
          .limit(1),
        db
          .select()
          .from(enrollmentPaymentLinks)
          .where(eq(enrollmentPaymentLinks.enrollmentRequestId, row.id))
          .orderBy(asc(enrollmentPaymentLinks.sequence), asc(enrollmentPaymentLinks.id)),
      ]);

      const totalPayments = planRows[0]?.numberOfPayments ?? 1;
      const downPaymentAmount = planRows[0]?.downPayment ?? 0;
      const dueSessions = parseInstallmentDueSessions(planRows[0]?.installmentDueSessions, totalPayments);
      const installmentAmounts = computeInstallmentAmounts(row.tuitionRate, downPaymentAmount, totalPayments);
      const isInstallment = totalPayments > 1;
      const linkMap = new Map(linkRows.map((l) => [`${l.kind}-${l.sequence}`, l]));
      const activeUnpaidWithDeadline = linkRows.find((l) => !l.isPaid && !l.expiredAt && l.expiresAt);
      if (activeUnpaidWithDeadline?.expiresAt) {
        activeDeadlineText = formatDeadlinePht(activeUnpaidWithDeadline.expiresAt);
      }

      if (isInstallment) {
        const dpLink = linkMap.get("down_payment-1");
        paymentStages.push({
          kind: "down_payment",
          sequence: 1,
          label: "Down Payment",
          amount: dpLink?.amount ?? downPaymentAmount,
          referenceId: dpLink?.referenceId ?? null,
          emailSentAt: dpLink?.emailSentAt ? dpLink.emailSentAt.toISOString() : null,
          isPaid: dpLink?.isPaid ?? false,
        });
        for (let seq = 1; seq <= totalPayments; seq += 1) {
          const link = linkMap.get(`installment-${seq}`);
          paymentStages.push({
            kind: "installment",
            sequence: seq,
            label: `Payment ${seq} of ${totalPayments}`,
            amount: link?.amount ?? installmentAmounts[seq - 1] ?? 0,
            dueSession: dueSessions[seq - 1] ?? null,
            referenceId: link?.referenceId ?? null,
            emailSentAt: link?.emailSentAt ? link.emailSentAt.toISOString() : null,
            isPaid: link?.isPaid ?? false,
          });
        }
      } else {
        const fullLink = linkMap.get("installment-1");
        paymentStages.push({
          kind: "installment",
          sequence: 1,
          label: "Full Payment",
          amount: fullLink?.amount ?? row.tuitionRate,
          referenceId: fullLink?.referenceId ?? null,
          emailSentAt: fullLink?.emailSentAt ? fullLink.emailSentAt.toISOString() : null,
          isPaid: fullLink?.isPaid ?? false,
        });
      }
    }
  } catch {
    databaseError = true;
  }

  if (databaseError) {
    return (
      <p className={ADMIN_ERROR_BANNER_CLASS}>
        Enrollment request details are temporarily unavailable.
      </p>
    );
  }

  if (!request) {
    notFound();
  }

  const refCode = request.uuid;
  const initials = getNameInitials(request.fullName);
  const statusInfo = statusMeta[request.status];
  const facebookHref = getFacebookHref(request.facebook);
  const submittedDate = request.createdAt.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
  const submittedTime = request.createdAt.toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit",
  });
  const isEnrolled = request.status === "ENROLLED";
  const isInstallment = paymentStages.length > 1;
  const isDownPaymentPaid =
    request.isFullyPaid || (paymentStages.find((stage) => stage.kind === "down_payment")?.isPaid ?? false);
  const canConfirmEnrollment = request.isFullyPaid || (isInstallment && isDownPaymentPaid);
  const confirmDisabledReason = isInstallment
    ? "Verify the down payment first before confirming enrollment"
    : "Verify tuition payment first before confirming enrollment";
  const addressDisplay = request.country && request.country !== "Philippines"
    ? `${request.cityMunicipality}, ${request.province}, ${request.country}`
    : `${request.cityMunicipality}, ${request.province}`;

  return (
    <AdminBusyProvider>
      <div className="space-y-6">
      <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
        <Link
          href="/admin/submissions/enrollments"
          className="inline-flex items-center gap-1.5 font-semibold text-red-800 transition-colors hover:text-red-900"
        >
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          Enrollments
        </Link>
        <span aria-hidden="true">/</span>
        <span className="font-mono text-slate-600">{refCode}</span>
      </div>

      <section className={`${ADMIN_CARD_CLASS} p-5 sm:p-6`}>
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-w-0 flex-1 items-center gap-4">
            <div
              aria-hidden="true"
              className="flex size-12 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-slate-100 font-heading text-base font-bold text-blue-950"
            >
              {initials}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-heading text-xl font-bold text-blue-950">
                  {request.fullName}
                </h1>
                <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${statusInfo.pillClass}`}>
                  <span className={`size-1.5 rounded-full ${statusInfo.dotClass}`} aria-hidden="true" />
                  {statusInfo.label}
                </span>
                <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${SLOT_STATUS_META[request.slotStatus].pillClass}`}>
                  {SLOT_STATUS_META[request.slotStatus].detailLabel}
                </span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-slate-500">
                Submitted {submittedDate} · {submittedTime}
                {request.batchName ? ` · ${request.batchName}` : ""}
              </p>
              {activeDeadlineText && (
                <p className="mt-0.5 text-xs font-medium text-amber-800">
                  Payment deadline: {activeDeadlineText}
                </p>
              )}
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2 lg:flex-nowrap lg:justify-end">
            <EnrollmentSlotActions
              key={request.slotStatus}
              enrollmentUuid={request.uuid}
              slotStatus={request.slotStatus}
              isFullyPaid={request.isFullyPaid}
            />
            {(request.slotStatus === "HELD" || request.slotStatus === "CONFIRMED") && (
              <>
                <EnrollmentPaymentStatusButton
                  key={String(request.isFullyPaid)}
                  enrollmentUuid={request.uuid}
                  initialIsFullyPaid={request.isFullyPaid}
                />
                <EnrollmentCohortButton
                  key={`${request.status}-${String(canConfirmEnrollment)}`}
                  enrollmentUuid={request.uuid}
                  batchName={request.batchName}
                  initialIsEnrolled={isEnrolled}
                  canConfirm={canConfirmEnrollment}
                  disabledReason={confirmDisabledReason}
                />
              </>
            )}
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <section className={`${ADMIN_CARD_CLASS} divide-y divide-slate-200`}>
          <div className="p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <h2 className="flex items-center gap-2 font-heading text-base font-bold text-blue-950">
                <User className="size-4 text-red-800" aria-hidden="true" />
                Student Details
              </h2>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Applicant Profile
              </span>
            </div>

            <dl className="mt-5 grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
              <DetailItem label="Full Name" value={request.fullName} />
              <DetailItem label="Email Address" value={request.email} />
              <DetailItem label="Mobile Number" value={request.mobile} />
              {request.viberWhatsapp && (
                <DetailItem label="Viber / WhatsApp Number" value={request.viberWhatsapp} />
              )}
              <DetailItem label="City / Province" value={addressDisplay} />
              <DetailItem label="Occupation / Course" value={getSituationSummary(request)} />
              <DetailItem
                label="Facebook Name or Profile Link (for Class GC)"
                className={request.viberWhatsapp ? "sm:col-span-2" : ""}
                value={
                  facebookHref ? (
                    <a
                      href={facebookHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="break-all font-medium text-red-800 underline decoration-red-200 underline-offset-2 hover:text-red-900"
                    >
                      {request.facebook}
                    </a>
                  ) : (
                    request.facebook
                  )
                }
              />
            </dl>
          </div>

          <div className="p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <h2 className="flex items-center gap-2 font-heading text-base font-bold text-blue-950">
                <Languages className="size-4 text-red-800" aria-hidden="true" />
                Spanish Background
              </h2>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Placement
              </span>
            </div>

            <dl className="mt-5 grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
              <DetailItem
                label="Current Spanish Level"
                value={
                  <span className="inline-flex rounded-md border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-blue-950">
                    {request.proficiency}
                  </span>
                }
              />
              <DetailItem
                label="Studied Spanish Before?"
                value={request.studiedSpanish ? "Yes" : "No"}
              />
              <DetailItem
                label="Where or How Studied"
                className="sm:col-span-2"
                value={request.studyDetails ?? "—"}
              />
              <DetailItem
                label="Main Reason for Learning Spanish"
                className="sm:col-span-2"
                value={request.learningGoal}
              />
            </dl>
          </div>

          <div className="p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <h2 className="flex items-center gap-2 font-heading text-base font-bold text-blue-950">
                <MessageSquare className="size-4 text-red-800" aria-hidden="true" />
                Contact &amp; Notes
              </h2>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Communication
              </span>
            </div>

            <dl className="mt-5 grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
              <DetailItem label="Best Way to Contact" value={request.contactMethod} />
              <DetailItem label="How They Heard About AER" value={request.leadSource} />
              <div className="sm:col-span-2">
                <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Questions, Concerns, or Schedule Notes
                </dt>
                <dd className="mt-1.5 whitespace-pre-wrap rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-3 text-sm leading-relaxed text-slate-700">
                  {request.notes?.trim() ? request.notes : "No additional notes provided."}
                </dd>
              </div>
            </dl>
          </div>
        </section>

        <aside className="space-y-6">
          <section className={`${ADMIN_CARD_CLASS} border-blue-200/80 p-5 ring-1 ring-blue-100 sm:p-6`}>
            <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <h2 className="font-heading text-base font-bold text-blue-950">
                  Admissions Progress
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  {isInstallment
                    ? "Verify down payment to unlock confirmation."
                    : "Verify tuition payment to unlock confirmation."}
                </p>
              </div>
              <span className="shrink-0 rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-blue-950">
                {isInstallment ? "Installment" : "Full Payment"}
              </span>
            </div>
            <ol className="mt-4 space-y-4">
              <li className="flex items-start gap-3">
                <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
                  <Check className="size-3.5" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-xs font-semibold text-blue-950">Application Received</p>
                  <p className="text-xs text-slate-500">
                    {submittedDate} · {submittedTime}
                  </p>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <span className={`mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full ${
                  request.isFullyPaid
                    ? "bg-emerald-50 text-emerald-700"
                    : isInstallment && isDownPaymentPaid
                      ? "bg-blue-50 text-blue-800"
                      : "bg-slate-100 text-slate-500"
                }`}>
                  {request.isFullyPaid
                    ? <Check className="size-3.5" aria-hidden="true" />
                    : <Clock className="size-3.5" aria-hidden="true" />}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-blue-950">Payment Verification</p>
                  <p className="text-xs text-slate-500">
                    {request.isFullyPaid
                      ? "Verified · Tuition fully paid"
                      : isInstallment && isDownPaymentPaid
                        ? "Down payment verified · Balance pending"
                        : isInstallment
                          ? "Awaiting down payment verification"
                          : "Awaiting payment verification"}
                  </p>
                  {isInstallment && (
                    <ul className="mt-2.5 space-y-1.5 rounded-lg border border-slate-200/80 bg-slate-50/70 p-2.5">
                      {paymentStages.map((stage) => {
                        const paid = request.isFullyPaid || stage.isPaid;
                        return (
                          <li
                            key={`${stage.kind}-${stage.sequence}`}
                            className="flex items-center justify-between gap-2 text-[11px]"
                          >
                            <span className="flex items-center gap-1.5 font-medium text-slate-700">
                              {paid ? (
                                <Check className="size-3 text-emerald-600" aria-hidden="true" />
                              ) : (
                                <Clock className="size-3 text-slate-400" aria-hidden="true" />
                              )}
                              {stage.label}
                            </span>
                            <span
                              className={`font-semibold ${
                                paid ? "text-emerald-700" : "text-slate-500"
                              }`}
                            >
                              {paid ? "Verified" : "Pending"}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              </li>
              <li className="flex items-start gap-3">
                <span className={`mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full ${
                  isEnrolled ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"
                }`}>
                  {isEnrolled
                    ? <Check className="size-3.5" aria-hidden="true" />
                    : <Clock className="size-3.5" aria-hidden="true" />}
                </span>
                <div>
                  <p className="text-xs font-semibold text-blue-950">Enrollment Confirmed</p>
                  <p className="text-xs text-slate-500">
                    {isEnrolled
                      ? (request.batchName ?? "Enrolled")
                      : canConfirmEnrollment
                        ? "Ready for admin confirmation"
                        : isInstallment
                          ? "Locked until down payment is verified"
                          : "Locked until tuition payment is verified"}
                  </p>
                </div>
              </li>
            </ol>
          </section>

          <EnrollmentPaymentStagesCard
            key={`${request.isFullyPaid}-${paymentStages.map((s) => `${s.isPaid}-${s.referenceId ?? ""}`).join(",")}`}
            enrollmentUuid={request.uuid}
            isFullyPaid={request.isFullyPaid}
            initialStages={paymentStages}
          />

          <section className={`${ADMIN_CARD_CLASS} p-5 sm:p-6`}>
            <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <h2 className="font-heading text-base font-bold text-blue-950">
                Schedule &amp; Tuition
              </h2>
              <Receipt className="size-4 text-red-800" aria-hidden="true" />
            </div>

            <dl className="mt-4 space-y-4">
              <DetailItem label="Enrollment Batch" value={request.batchName ?? "—"} />
              <DetailItem label="Schedule Applying For" value={request.schedule} />
              <div className="rounded-lg border border-red-200 bg-red-50/40 p-3.5">
                <dt className="text-[11px] font-semibold uppercase tracking-wider text-red-800">
                  Tuition Rate
                </dt>
                <dd className="mt-1 text-sm font-bold text-blue-950">
                  {request.tuitionPlan} — {formatTuitionRate(request.tuitionRate)}
                </dd>
              </div>
              <DetailItem label="Preferred Payment Method" value={request.paymentMethod} />
            </dl>
          </section>
        </aside>
      </div>
    </div>
    </AdminBusyProvider>
  );
}
