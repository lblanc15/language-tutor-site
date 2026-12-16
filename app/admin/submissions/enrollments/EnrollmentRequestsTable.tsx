import type { EnrollmentRequestStatus } from "@/lib/db/schema";
import { formatTuitionRate } from "@/lib/utils";
import { ADMIN_CARD_CLASS } from "../../_components/AdminUI";
import { EnrollmentRequestDelete } from "../../enrollments/EnrollmentRequestDelete";
import {
  getEnrollmentRetentionDays,
  getFacebookHref,
  getNameInitials,
  isEnrollmentEligibleForDeletion,
} from "../../enrollments/helpers";
import { EnrollmentSubmissionRow } from "./EnrollmentSubmissionRow";

export type EnrollmentRequestListItem = {
  id: number;
  uuid: string;
  createdAt: Date;
  fullName: string;
  email: string;
  mobile: string;
  viberWhatsapp: string | null;
  facebook: string;
  country: string;
  province: string;
  cityMunicipality: string;
  schedule: string;
  tuitionPlan: string;
  tuitionRate: number;
  paymentMethod: string;
  status: EnrollmentRequestStatus;
  isFullyPaid: boolean;
  batchName: string | null;
};

function parseScheduleParts(schedule: string) {
  const dashIndex = schedule.indexOf(" — ");
  if (dashIndex === -1) {
    return { title: schedule, days: "", timeRange: "" };
  }

  const title = schedule.slice(0, dashIndex).trim();
  const rest = schedule.slice(dashIndex + 3).trim();
  const dotIndex = rest.indexOf(" · ");
  if (dotIndex === -1) {
    return { title, days: rest, timeRange: "" };
  }

  return {
    title,
    days: rest.slice(0, dotIndex).trim(),
    timeRange: rest.slice(dotIndex + 3).trim(),
  };
}

export function EnrollmentRequestsTable({
  requests,
  emptyMessage,
}: {
  requests: EnrollmentRequestListItem[];
  emptyMessage: string;
}) {
  if (requests.length === 0) {
    return (
      <p className={`mt-6 ${ADMIN_CARD_CLASS} p-6 font-body text-sm text-slate-600`}>
        {emptyMessage}
      </p>
    );
  }

  return (
    <div className={`mt-6 overflow-x-auto ${ADMIN_CARD_CLASS}`}>
      <table className="min-w-full text-left font-body text-sm">
        <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
          <tr>
            <th className="px-4 py-3.5 font-semibold">Received</th>
            <th className="px-4 py-3.5 font-semibold">Enrollee</th>
            <th className="px-4 py-3.5 font-semibold">Facebook</th>
            <th className="px-4 py-3.5 font-semibold">Batch</th>
            <th className="px-4 py-3.5 font-semibold">Tuition</th>
            <th className="px-4 py-3.5 font-semibold">Fully Paid</th>
            <th className="px-4 py-3.5 font-semibold">Preferred Schedule</th>
            <th className="px-4 py-3.5 font-semibold">Address</th>
            <th className="px-4 py-3.5 text-right font-semibold">
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 text-slate-700">
          {requests.map((request) => {
            const scheduleParts = parseScheduleParts(request.schedule);
            const facebookHref = getFacebookHref(request.facebook);
            const canDelete = isEnrollmentEligibleForDeletion(request.status, request.createdAt);
            const retentionDays = getEnrollmentRetentionDays(request.status);

            return (
              <EnrollmentSubmissionRow key={request.uuid} uuid={request.uuid}>
                <td className="whitespace-nowrap px-4 py-4 align-top text-xs text-slate-500">
                  <p className="font-medium text-slate-700">
                    {request.createdAt.toLocaleDateString(undefined, {
                      year: "numeric",
                      month: "short",
                      day: "numeric",
                    })}
                  </p>
                  <p>
                    {request.createdAt.toLocaleTimeString(undefined, {
                      hour: "numeric",
                      minute: "2-digit",
                    })}
                  </p>
                </td>
                <td className="min-w-56 px-4 py-4 align-top">
                  <div className="flex items-start gap-3">
                    <span
                      aria-hidden="true"
                      className="flex size-9 shrink-0 items-center justify-center rounded-full border border-red-200 bg-red-50 font-heading text-xs font-bold text-red-800"
                    >
                      {getNameInitials(request.fullName)}
                    </span>
                    <div className="min-w-0">
                      <p className="font-semibold text-blue-950">{request.fullName}</p>
                      <p className="text-xs text-slate-500">{request.email}</p>
                      <p className="text-xs text-slate-500">{request.mobile}</p>
                      {request.viberWhatsapp && (
                        <p className="text-xs text-slate-500">Viber/WhatsApp: {request.viberWhatsapp}</p>
                      )}
                    </div>
                  </div>
                </td>
                <td className="max-w-44 px-4 py-4 align-top text-xs text-slate-600">
                  {facebookHref ? (
                    <a
                      href={facebookHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="break-all font-medium text-blue-950 underline decoration-slate-300 underline-offset-2 hover:text-red-800"
                    >
                      {request.facebook}
                    </a>
                  ) : (
                    <span className="break-words">{request.facebook || "—"}</span>
                  )}
                </td>
                <td className="whitespace-nowrap px-4 py-4 align-top text-xs font-semibold text-slate-700">
                  {request.batchName ?? "—"}
                </td>
                <td className="whitespace-nowrap px-4 py-4 align-top">
                  <p className="font-semibold text-blue-950">{request.tuitionPlan}</p>
                  <p className="text-xs font-medium text-slate-700">{formatTuitionRate(request.tuitionRate)}</p>
                  <p className="text-xs text-slate-500">{request.paymentMethod}</p>
                </td>
                <td className="whitespace-nowrap px-4 py-4 align-top">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                      request.isFullyPaid
                        ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                        : "border-amber-200 bg-amber-50 text-amber-800"
                    }`}
                  >
                    <span
                      className={`size-1.5 rounded-full ${
                        request.isFullyPaid ? "bg-emerald-600" : "bg-amber-600"
                      }`}
                      aria-hidden="true"
                    />
                    {request.isFullyPaid ? "Yes" : "No"}
                  </span>
                </td>
                <td className="min-w-48 px-4 py-4 align-top">
                  <p className="font-medium text-slate-800">{scheduleParts.title}</p>
                  {scheduleParts.days && (
                    <p className="text-xs text-slate-500">{scheduleParts.days}</p>
                  )}
                  {scheduleParts.timeRange && (
                    <p className="text-xs text-slate-500">{scheduleParts.timeRange}</p>
                  )}
                </td>
                <td className="min-w-44 px-4 py-4 align-top text-xs text-slate-600">
                  <p className="font-medium text-slate-700">{request.cityMunicipality}</p>
                  <p>{request.province}</p>
                  <p className="text-slate-500">{request.country}</p>
                </td>
                <td className="whitespace-nowrap px-4 py-4 align-top text-right">
                  {canDelete ? (
                    <EnrollmentRequestDelete
                      uuid={request.uuid}
                      fullName={request.fullName}
                      retentionDays={retentionDays}
                    />
                  ) : null}
                </td>
              </EnrollmentSubmissionRow>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
