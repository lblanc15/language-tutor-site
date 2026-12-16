import { desc, eq, ne } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { enrollmentBatches, enrollmentRequests } from "@/lib/db/schema";
import { ADMIN_ERROR_BANNER_CLASS } from "../../_components/AdminUI";
import {
  EnrollmentRequestsTable,
  type EnrollmentRequestListItem,
} from "./EnrollmentRequestsTable";

export default async function EnrollmentSubmissionsPage() {
  let requests: EnrollmentRequestListItem[] = [];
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
        status: enrollmentRequests.status,
        isFullyPaid: enrollmentRequests.isFullyPaid,
        batchName: enrollmentBatches.name,
      })
      .from(enrollmentRequests)
      .leftJoin(enrollmentBatches, eq(enrollmentRequests.batchId, enrollmentBatches.id))
      .where(ne(enrollmentRequests.status, "ENROLLED"))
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

  return (
    <EnrollmentRequestsTable
      requests={requests}
      emptyMessage="No enrollment requests yet."
    />
  );
}
