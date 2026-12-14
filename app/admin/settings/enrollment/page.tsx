import { EnrollmentSettingsForm } from "@/app/components/client/forms/enrollment-settings/EnrollmentSettingsForm";
import type { SettingsSection } from "@/app/components/client/forms/enrollment-settings/types";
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
  let databaseError = false;

  try {
    [settings, paymentMethods] = await Promise.all([
      getEnrollmentSettings(),
      getPaymentMethods(),
    ]);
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
        />
      )}
    </div>
  );
}
