import { BookOpen, CircleQuestionMark, Home, Mail, User } from "lucide-react";

export const SITE_NAV_ITEMS = [
  { label: "Home", Icon: Home },
  { label: "Courses", Icon: BookOpen },
  { label: "Founders", Icon: User },
  { label: "Faq", Icon: CircleQuestionMark },
  { label: "Contact", Icon: Mail },
] as const;

export const SITE_SECTION_IDS = SITE_NAV_ITEMS.map(({ label }) => label);
