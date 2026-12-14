import { eq } from "drizzle-orm";
import {
  ArrowLeft,
  Check,
  Clock,
  Languages,
  MessageSquare,
  Receipt,
  User,
  UserPlus,
} from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { getDb } from "@/lib/db";
import { enrollmentBatches, enrollmentRequests } from "@/lib/db/schema";
import { formatTuitionRate } from "@/lib/utils";
import {
  ADMIN_CARD_CLASS,
  ADMIN_ERROR_BANNER_CLASS,
  ADMIN_PRIMARY_BUTTON_CLASS,
} from "../../_components/AdminUI";
import { getFacebookHref, getNameInitials } from "../helpers";
import { EnrollmentPaymentStatusButton } from "./EnrollmentPaymentStatusButton";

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
    isFullyPaid: boolean;
    paidVerifiedAt: Date | null;
    batchName: string | null;
  } | undefined;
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
        isFullyPaid: enrollmentRequests.isFullyPaid,
        paidVerifiedAt: enrollmentRequests.paidVerifiedAt,
        batchName: enrollmentBatches.name,
      })
      .from(enrollmentRequests)
      .leftJoin(enrollmentBatches, eq(enrollmentRequests.batchId, enrollmentBatches.id))
      .where(eq(enrollmentRequests.uuid, parsedUuid.data))
      .limit(1);

    request = row;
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
  const addressDisplay = request.country && request.country !== "Philippines"
    ? `${request.cityMunicipality}, ${request.province}, ${request.country}`
    : `${request.cityMunicipality}, ${request.province}`;

  return (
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
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div
              aria-hidden="true"
              className="flex size-12 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-slate-100 font-heading text-base font-bold text-blue-950"
            >
              {initials}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="font-heading text-xl font-bold text-blue-950">
                  {request.fullName}
                </h1>
                <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${statusInfo.pillClass}`}>
                  <span className={`size-1.5 rounded-full ${statusInfo.dotClass}`} aria-hidden="true" />
                  {statusInfo.label}
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-500">
                Submitted {submittedDate} · {submittedTime} · Ref #{refCode}
                {request.batchName ? ` · ${request.batchName}` : ""}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <EnrollmentPaymentStatusButton
              enrollmentUuid={request.uuid}
              initialIsFullyPaid={request.isFullyPaid}
            />
            <Button
              type="button"
              disabled
              title="Cohort assignment will be enabled with the payment workflow"
              className={`h-9 gap-1.5 px-3.5 text-xs ${ADMIN_PRIMARY_BUTTON_CLASS}`}
            >
              <UserPlus className="size-4" aria-hidden="true" />
              {isEnrolled ? "Added to Cohort" : "Add to Cohort"}
            </Button>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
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

          <section className={`${ADMIN_CARD_CLASS} p-5 sm:p-6`}>
            <h2 className="border-b border-slate-100 pb-4 font-heading text-base font-bold text-blue-950">
              Admissions Progress
            </h2>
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
                  request.isFullyPaid || isEnrolled ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"
                }`}>
                  {request.isFullyPaid || isEnrolled
                    ? <Check className="size-3.5" aria-hidden="true" />
                    : <Clock className="size-3.5" aria-hidden="true" />}
                </span>
                <div>
                  <p className="text-xs font-semibold text-blue-950">Payment Verification</p>
                  <p className="text-xs text-slate-500">
                    {request.isFullyPaid
                      ? "Verified · Tuition fully paid"
                      : isEnrolled
                        ? "Verified"
                        : "Awaiting admin review"}
                  </p>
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
                  <p className="text-xs font-semibold text-blue-950">Added to Cohort</p>
                  <p className="text-xs text-slate-500">
                    {isEnrolled ? (request.batchName ?? "Assigned") : "Pending cohort assignment"}
                  </p>
                </div>
              </li>
            </ol>
          </section>
        </aside>
      </div>
    </div>
  );
}
