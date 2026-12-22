import { RefreshCw, Send, Undo2, UserMinus, type LucideIcon } from "lucide-react";
import type { EnrollmentSlotStatus } from "@/lib/db/schema";

export type SlotAction = "promote" | "reissue" | "release" | "waitlist";

export type SlotActionConfig = {
  action: SlotAction;
  label: string;
  icon: LucideIcon;
  variant: "default" | "outline";
  className: string;
  successMessage: string;
  confirmMessage?: string;
};

export const SLOT_ACTION_CONFIGS: Record<SlotAction, SlotActionConfig> = {
  promote: {
    action: "promote",
    label: "Promote & Send Pay Link",
    icon: Send,
    variant: "default",
    className: "bg-red-800 text-white hover:bg-red-700",
    successMessage: "Student promoted and payment link sent.",
  },
  reissue: {
    action: "reissue",
    label: "Re-issue Pay Link",
    icon: RefreshCw,
    variant: "default",
    className: "bg-red-800 text-white hover:bg-red-700",
    successMessage: "Slot reissued and updated payment link sent.",
  },
  waitlist: {
    action: "waitlist",
    label: "Move to Waitlist",
    icon: Undo2,
    variant: "outline",
    className: "border-slate-300 bg-white text-slate-700 hover:bg-slate-50",
    successMessage: "Enrollment moved to waitlist.",
  },
  release: {
    action: "release",
    label: "Release Slot",
    icon: UserMinus,
    variant: "outline",
    className: "border-slate-300 bg-white text-slate-700 hover:border-red-200 hover:bg-red-50 hover:text-red-800",
    successMessage: "Slot released.",
    confirmMessage: "Release this student's slot and expire their unpaid payment link?",
  },
};

export function getAvailableSlotActions(
  slotStatus: EnrollmentSlotStatus,
  isFullyPaid: boolean,
): SlotAction[] {
  if (slotStatus === "WAITLISTED") return ["promote"];
  if (slotStatus === "EXPIRED" || slotStatus === "RELEASED") return ["reissue", "waitlist"];
  if (!isFullyPaid) return ["release"];
  return [];
}
