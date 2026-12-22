import { desc, eq, ne } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { enrollmentBatches, enrollmentRequests, type EnrollmentSlotStatus } from "@/lib/db/schema";
import { getScheduleSlotSummaries, type ScheduleSlotSummary } from "@/lib/enrollment/slots";
import { ADMIN_CARD_CLASS, ADMIN_ERROR_BANNER_CLASS } from "../../_components/AdminUI";
import { VALID_SLOT_STATUSES } from "./constants";
import { EnrollmentSubmissionsClient } from "./EnrollmentSubmissionsClient";
import type { EnrollmentRequestListItem } from "./EnrollmentRequestsTable";
import type { EnrollmentSortOrder } from "./types";

export default async function EnrollmentSubmissionsPage({
  searchParams,
}: {
  searchParams?: Promise<{ schedule?: string; slotStatus?: string; sort?: string }>;
}) {
  const resolvedParams = (await searchParams) ?? {};
  let requests: EnrollmentRequestListItem[] = [];
  let slotSummaries: ScheduleSlotSummary[] = [];
  let activeBatchName: string | null = null;
  let databaseError = false;

  try {
    const db = await getDb();
    const [activeBatch] = await db
      .select({ id: enrollmentBatches.id, name: enrollmentBatches.name })
      .from(enrollmentBatches)
      .where(eq(enrollmentBatches.active, true))
      .limit(1);

    activeBatchName = activeBatch?.name ?? null;

    [requests, slotSummaries] = await Promise.all([
      db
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
          status: enrollmentRequests.status,
          slotStatus: enrollmentRequests.slotStatus,
          waitlistedAt: enrollmentRequests.waitlistedAt,
          isFullyPaid: enrollmentRequests.isFullyPaid,
          batchName: enrollmentBatches.name,
        })
        .from(enrollmentRequests)
        .leftJoin(enrollmentBatches, eq(enrollmentRequests.batchId, enrollmentBatches.id))
        .where(ne(enrollmentRequests.status, "ENROLLED"))
        .orderBy(desc(enrollmentRequests.createdAt))
        .limit(50),
      getScheduleSlotSummaries(db, activeBatch?.id ?? null),
    ]);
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

  const scheduleNames = slotSummaries.map((summary) => summary.name);
  const initialScheduleFilter =
    resolvedParams.schedule && scheduleNames.includes(resolvedParams.schedule)
      ? resolvedParams.schedule
      : "all";
  const initialSlotFilter =
    resolvedParams.slotStatus && VALID_SLOT_STATUSES.has(resolvedParams.slotStatus as EnrollmentSlotStatus)
      ? resolvedParams.slotStatus
      : "all";
  const initialSortOrder: EnrollmentSortOrder =
    resolvedParams.sort === "oldest"
      ? "oldest"
      : resolvedParams.sort === "newest"
        ? "newest"
        : initialSlotFilter === "WAITLISTED"
          ? "oldest"
          : "newest";

  return (
    <div className="space-y-4">
      <div className={`mt-6 p-4 ${ADMIN_CARD_CLASS}`}>
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Schedule Slot Capacity {activeBatchName ? `· ${activeBatchName}` : ""}
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {slotSummaries.map((summary) => (
              <span
                key={summary.scheduleId}
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${
                  summary.overCapacity
                    ? "border-red-200 bg-red-50 text-red-800"
                    : summary.waitlisted > 0
                      ? "border-amber-200 bg-amber-50 text-amber-800"
                      : "border-slate-200 bg-slate-50 text-blue-950"
                }`}
              >
                <span>{summary.name}:</span>
                <span>
                  {summary.occupied} / {summary.maxSlots}
                </span>
                {summary.waitlisted > 0 && (
                  <span className="text-amber-700">· {summary.waitlisted} waitlisted</span>
                )}
              </span>
            ))}
          </div>
        </div>
      </div>

      <EnrollmentSubmissionsClient
        requests={requests}
        scheduleNames={scheduleNames}
        initialScheduleFilter={initialScheduleFilter}
        initialSlotFilter={initialSlotFilter}
        initialSortOrder={initialSortOrder}
        emptyMessage="No enrollment requests yet."
      />
    </div>
  );
}
