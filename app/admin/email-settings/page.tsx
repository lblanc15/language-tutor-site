import { redirect } from "next/navigation";

export default function LegacyEmailSettingsPage() {
  redirect("/admin/settings/email");
}
