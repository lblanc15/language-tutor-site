import { EnrollmentSettingsForm } from "@/app/components/client/forms/enrollment-settings/EnrollmentSettingsForm";
import type { SettingsSection } from "@/app/components/client/forms/enrollment-settings/types";
import { getDb } from "@/lib/db";
import { getScheduleSlotSummaries, type ScheduleSlotSummary } from "@/lib/enrollment/slots";
import { getEnrollmentSettings } from "@/lib/settings/enrollment";
import { getPaymentMethods } from "@/lib/settings/payment-methods";
import { ADMIN_ERROR_BANNER_CLASS } from "../../_components/AdminUI";

const validSections = new Set<SettingsSection>([
  "tuition",
  "schedules",
  "proficiency",
  "learningReasons",
  "paymentMethods",
  "batch",
]);

function resolveSection(value: string | string[] | undefined): SettingsSection {
  const candidate = Array.isArray(value) ? value[0] : value;
  return candidate && validSections.has(candidate as SettingsSection)
    ? (candidate as SettingsSection)
    : "tuition";
}

export default async function EnrollmentSettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ section?: string | string[] }>;
}) {
  const resolvedSearchParams = await searchParams;
  const initialSection = resolveSection(resolvedSearchParams.section);

  let settings;
  let paymentMethods;
  let slotSummaries: ScheduleSlotSummary[] = [];
  let databaseError = false;

  try {
    const db = await getDb();
    [settings, paymentMethods] = await Promise.all([
      getEnrollmentSettings(),
      getPaymentMethods(),
    ]);
    slotSummaries = await getScheduleSlotSummaries(db, settings.currentBatch?.id ?? null);
  } catch {
    databaseError = true;
  }

  return (
    <div>
      {databaseError ? (
        <p className={`mt-6 max-w-xl ${ADMIN_ERROR_BANNER_CLASS}`}>
          Enrollment settings are temporarily unavailable.
        </p>
      ) : (
        <EnrollmentSettingsForm
          initialSection={initialSection}
          tuitionPlans={settings?.tuitionPlans ?? []}
          schedules={settings?.schedules ?? []}
          proficiencyLevels={settings?.proficiencyLevels ?? []}
          learningReasons={settings?.learningReasons ?? []}
          paymentMethods={paymentMethods ?? []}
          batches={settings?.batches ?? []}
          initialPaymentWindowMinutes={settings?.paymentWindowMinutes ?? 2880}
          initialAcceptingEnrollments={settings?.acceptingEnrollments ?? true}
          slotSummaries={slotSummaries}
        />
      )}
    </div>
  );
}
