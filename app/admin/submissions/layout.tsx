import { AdminSubNav } from "../_components/AdminSubNav";
import { AdminPageHeader } from "../_components/AdminUI";

const submissionTabs = [
  { href: "/admin/submissions/contact", label: "Contact" },
  { href: "/admin/submissions/enrollments", label: "Enrollments" },
] as const;

export default function SubmissionsLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div>
      <AdminPageHeader
        title="Submissions"
        description="Review incoming contact inquiries and enrollment requests."
      />
      <AdminSubNav label="Submission types" items={submissionTabs} />
      {children}
    </div>
  );
}
