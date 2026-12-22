import { desc, eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { enrollmentBatches, enrollmentRequests } from "@/lib/db/schema";
import { ADMIN_ERROR_BANNER_CLASS, AdminPageHeader } from "../_components/AdminUI";
import {
  EnrollmentRequestsTable,
  type EnrollmentRequestListItem,
} from "../submissions/enrollments/EnrollmentRequestsTable";

export default async function AdminEnrolleesPage() {
  let enrollees: EnrollmentRequestListItem[] = [];
  let databaseError = false;

  try {
    const db = await getDb();
    enrollees = await db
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
      .where(eq(enrollmentRequests.status, "ENROLLED"))
      .orderBy(desc(enrollmentRequests.createdAt))
      .limit(100);
  } catch {
    databaseError = true;
  }

  return (
    <div>
      <AdminPageHeader
        title="Enrollees"
        description="View all officially enrolled students."
      />
      {databaseError ? (
        <p className={`mt-6 ${ADMIN_ERROR_BANNER_CLASS}`}>
          Enrollees are temporarily unavailable.
        </p>
      ) : (
        <EnrollmentRequestsTable
          requests={enrollees}
          showSlotColumn={false}
          emptyMessage="No enrolled students yet."
        />
      )}
    </div>
  );
}
