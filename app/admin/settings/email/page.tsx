import { getAdminEmailSettings } from "@/lib/settings/admin-email";
import { ADMIN_ERROR_BANNER_CLASS } from "../../_components/AdminUI";
import { EmailSettingsForm } from "./EmailSettingsForm";

export default async function EmailSettingsPage() {
  let settings = null;
  let databaseError = false;

  try {
    settings = await getAdminEmailSettings();
  } catch {
    databaseError = true;
  }

  return (
    <div>
      {databaseError ? (
        <p className={`mt-6 max-w-xl ${ADMIN_ERROR_BANNER_CLASS}`}>
          Email settings are temporarily unavailable.
        </p>
      ) : (
        <EmailSettingsForm activeEmail={settings?.activeEmail ?? null} />
      )}
    </div>
  );
}
