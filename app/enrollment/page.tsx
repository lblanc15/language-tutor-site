import type { Metadata } from "next";
import { EnrollmentRegistrationForm } from "@/app/components/client/forms/EnrollmentRegistrationForm";

export const metadata: Metadata = {
  title: "Enrollment | Academia de Español Rico",
  description:
    "Register for online Spanish classes at Academia de Español Rico. Choose your schedule, tuition plan, and proficiency level.",
  alternates: {
    canonical: "/enrollment",
  },
  openGraph: {
    url: "/enrollment",
  },
};

export default function EnrollmentPage() {
  return <EnrollmentRegistrationForm />;
}
