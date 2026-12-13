import { AdminSubNav } from "../_components/AdminSubNav";
import { AdminPageHeader } from "../_components/AdminUI";

const settingsTabs = [
  { href: "/admin/settings/email", label: "Email" },
  { href: "/admin/settings/enrollment", label: "Enrollment" },
] as const;

export default function SettingsLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div>
      <AdminPageHeader
        title="Settings"
        description="Manage notification email addresses, enrollment batches, options, tuition plans, and class schedules."
      />
      <AdminSubNav label="Settings categories" items={settingsTabs} />
      {children}
    </div>
  );
}
