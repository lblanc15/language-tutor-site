import { EnrollmentSettingsForm } from "@/app/components/client/forms/enrollment-settings/EnrollmentSettingsForm";
import type { SettingsSection } from "@/app/components/client/forms/enrollment-settings/types";
import { getEnrollmentSettings } from "@/lib/settings/enrollment";
import { ADMIN_ERROR_BANNER_CLASS } from "../../_components/AdminUI";

const validSections = new Set<SettingsSection>([
  "tuition",
  "schedules",
  "proficiency",
  "learningReasons",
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
  let databaseError = false;

  try {
    settings = await getEnrollmentSettings();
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
          batches={settings?.batches ?? []}
        />
      )}
    </div>
  );
}
