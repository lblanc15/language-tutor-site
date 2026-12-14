import { desc, eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { enrollmentBatches, enrollmentRequests } from "@/lib/db/schema";
import { formatTuitionRate } from "@/lib/utils";
import { ADMIN_CARD_CLASS, ADMIN_ERROR_BANNER_CLASS } from "../../_components/AdminUI";
import { getFacebookHref } from "../../enrollments/helpers";
import { EnrollmentSubmissionRow } from "./EnrollmentSubmissionRow";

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

export default async function EnrollmentSubmissionsPage() {
  let requests: Array<{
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
    isFullyPaid: boolean;
    batchName: string | null;
  }> = [];
  let databaseError = false;

  try {
    const db = await getDb();
    requests = await db
      .select({
        id: enrollmentRequests.id,
        uuid: enrollmentRequests.uuid,
        createdAt: enrollmentRequests.createdAt,
        fullName: enrollmentRequests.fullName,
        email: enrollmentRequests.email,
        mobile: enrollmentRequests.mobile,
        viberWhatsapp: enrollmentRequests.viberWhatsapp,
        facebook: enrollmentRequests.facebook,
        country: enrollmentRequests.country,
        province: enrollmentRequests.province,
        cityMunicipality: enrollmentRequests.cityMunicipality,
        schedule: enrollmentRequests.schedule,
        tuitionPlan: enrollmentRequests.tuitionPlan,
        tuitionRate: enrollmentRequests.tuitionRate,
        paymentMethod: enrollmentRequests.paymentMethod,
        isFullyPaid: enrollmentRequests.isFullyPaid,
        batchName: enrollmentBatches.name,
      })
      .from(enrollmentRequests)
      .leftJoin(enrollmentBatches, eq(enrollmentRequests.batchId, enrollmentBatches.id))
      .orderBy(desc(enrollmentRequests.createdAt))
      .limit(50);
  } catch {
    databaseError = true;
  }

  if (databaseError) {
    return (
      <p className={`mt-6 ${ADMIN_ERROR_BANNER_CLASS}`}>
        Enrollment requests are temporarily unavailable.
      </p>
    );
  }

  if (requests.length === 0) {
    return (
      <p className={`mt-6 ${ADMIN_CARD_CLASS} p-6 font-body text-sm text-slate-600`}>
        No enrollment requests yet.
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
            <th className="px-4 py-3.5 font-semibold">Batch</th>
            <th className="px-4 py-3.5 font-semibold">Tuition</th>
            <th className="px-4 py-3.5 font-semibold">Payment</th>
            <th className="px-4 py-3.5 font-semibold">Preferred Schedule</th>
            <th className="px-4 py-3.5 font-semibold">Address</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 text-slate-700">
          {requests.map((request) => {
            const scheduleParts = parseScheduleParts(request.schedule);
            const facebookHref = getFacebookHref(request.facebook);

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
                <td className="min-w-52 px-4 py-4 align-top">
                  <p className="font-semibold text-blue-950">{request.fullName}</p>
                  <p className="text-xs text-slate-500">{request.email}</p>
                  <p className="text-xs text-slate-500">{request.mobile}</p>
                  {request.viberWhatsapp && (
                    <p className="text-xs text-slate-500">Viber/WhatsApp: {request.viberWhatsapp}</p>
                  )}
                  <p className="mt-1 text-xs text-slate-600">
                    FB:{" "}
                    {facebookHref ? (
                      <a
                        href={facebookHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-medium text-blue-950 underline decoration-slate-300 underline-offset-2 hover:text-red-800"
                      >
                        {request.facebook}
                      </a>
                    ) : (
                      <span>{request.facebook}</span>
                    )}
                  </p>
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
                    {request.isFullyPaid ? "Fully Paid" : "Unpaid"}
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
              </EnrollmentSubmissionRow>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
