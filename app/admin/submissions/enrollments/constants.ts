import type { EnrollmentSlotStatus } from "@/lib/db/schema";
import type { EnrollmentFiltersState, EnrollmentSortOrder, SlotLegendItem } from "./types";

export const PAGE_SIZE = 10;

export const SORT_ITEMS: Array<{ value: EnrollmentSortOrder; label: string }> = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first (FIFO)" },
];

export const SLOT_LEGEND: SlotLegendItem[] = [
  { status: "HELD", description: "Awaiting payment" },
  { status: "WAITLISTED", description: "Queued for next slot" },
  { status: "CONFIRMED", description: "Seat secured" },
  { status: "EXPIRED", description: "Deadline passed" },
  { status: "RELEASED", description: "Manually freed" },
];

export const VALID_SLOT_STATUSES = new Set<EnrollmentSlotStatus>(
  SLOT_LEGEND.map((item) => item.status),
);

export const DEFAULT_FILTERS_STATE: EnrollmentFiltersState = {
  scheduleFilter: "all",
  slotFilter: "all",
  sortOrder: "newest",
  page: 1,
};
