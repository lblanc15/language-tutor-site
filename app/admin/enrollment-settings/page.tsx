import { redirect } from "next/navigation";

export default function LegacyEnrollmentSettingsPage() {
  redirect("/admin/settings/enrollment");
}
