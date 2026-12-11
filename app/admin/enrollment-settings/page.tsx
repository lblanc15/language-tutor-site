import { EnrollmentSettingsForm } from "@/app/components/client/forms/enrollment-settings/EnrollmentSettingsForm";
import { getEnrollmentSettings } from "@/lib/settings/enrollment";

export default async function EnrollmentSettingsPage() {
  let settings;
  let databaseError = false;

  try {
    settings = await getEnrollmentSettings();
  } catch {
    databaseError = true;
  }

  return (
    <div className="mt-6">
      <h2 className="font-heading text-xl font-bold text-blue-950">Enrollment Settings</h2>
      <p className="mt-2 max-w-3xl font-body text-sm leading-relaxed text-slate-600">
        Configure enrollment batches, enrollment options, tuition plans, and recurring class days and times.
      </p>
      {databaseError ? (
        <p className="mt-5 max-w-xl rounded-lg border border-red-200 bg-red-50 p-4 font-body text-sm text-red-800">
          Enrollment settings are temporarily unavailable.
        </p>
      ) : (
        <EnrollmentSettingsForm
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
