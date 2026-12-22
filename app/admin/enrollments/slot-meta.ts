import {
  CalendarX2,
  CheckCircle2,
  Clock,
  Hourglass,
  UserMinus,
  type LucideIcon,
} from "lucide-react";
import type { EnrollmentSlotStatus } from "@/lib/db/schema";

export const SLOT_STATUS_META: Record<
  EnrollmentSlotStatus,
  {
    label: string;
    detailLabel: string;
    pillClass: string;
    icon: LucideIcon;
  }
> = {
  HELD: {
    label: "Held",
    detailLabel: "Slot Held",
    pillClass: "border-blue-200 bg-blue-50 text-blue-900",
    icon: Clock,
  },
  WAITLISTED: {
    label: "Waitlisted",
    detailLabel: "Waitlisted",
    pillClass: "border-amber-200 bg-amber-50 text-amber-800",
    icon: Hourglass,
  },
  CONFIRMED: {
    label: "Confirmed",
    detailLabel: "Slot Confirmed",
    pillClass: "border-emerald-200 bg-emerald-50 text-emerald-800",
    icon: CheckCircle2,
  },
  EXPIRED: {
    label: "Expired",
    detailLabel: "Slot Expired",
    pillClass: "border-red-200 bg-red-50 text-red-800",
    icon: CalendarX2,
  },
  RELEASED: {
    label: "Released",
    detailLabel: "Slot Released",
    pillClass: "border-slate-200 bg-slate-100 text-slate-600",
    icon: UserMinus,
  },
};
