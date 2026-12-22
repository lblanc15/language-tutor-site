import type { EnrollmentSlotStatus } from "@/lib/db/schema";

export type EnrollmentSortOrder = "newest" | "oldest";

export type EnrollmentFiltersState = {
  scheduleFilter: string;
  slotFilter: string;
  sortOrder: EnrollmentSortOrder;
  page: number;
};

export type EnrollmentFiltersAction =
  | { type: "SET_SCHEDULE"; schedule: string }
  | { type: "SET_SLOT_STATUS"; slotStatus: string }
  | { type: "SET_SORT"; sortOrder: EnrollmentSortOrder }
  | { type: "SET_PAGE"; page: number }
  | { type: "RESET" };

export type SlotLegendItem = {
  status: EnrollmentSlotStatus;
  description: string;
};
