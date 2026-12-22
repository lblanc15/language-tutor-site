import { DEFAULT_FILTERS_STATE } from "./constants";
import type { EnrollmentRequestListItem } from "./EnrollmentRequestsTable";
import type { EnrollmentFiltersAction, EnrollmentFiltersState } from "./types";

export function enrollmentFiltersReducer(
  state: EnrollmentFiltersState,
  action: EnrollmentFiltersAction,
): EnrollmentFiltersState {
  switch (action.type) {
    case "SET_SCHEDULE":
      return {
        ...state,
        scheduleFilter: action.schedule,
        page: 1,
      };
    case "SET_SLOT_STATUS":
      return {
        ...state,
        slotFilter: action.slotStatus,
        sortOrder: action.slotStatus === "WAITLISTED" ? "oldest" : state.sortOrder,
        page: 1,
      };
    case "SET_SORT":
      return {
        ...state,
        sortOrder: action.sortOrder,
        page: 1,
      };
    case "SET_PAGE":
      return {
        ...state,
        page: Math.max(1, action.page),
      };
    case "RESET":
      return DEFAULT_FILTERS_STATE;
  }
}

export function filterAndSortEnrollments(
  requests: EnrollmentRequestListItem[],
  state: Pick<EnrollmentFiltersState, "scheduleFilter" | "slotFilter" | "sortOrder">,
): EnrollmentRequestListItem[] {
  const { scheduleFilter, slotFilter, sortOrder } = state;

  const filtered = requests.filter((request) => {
    if (scheduleFilter !== "all") {
      const title = request.schedule.split(" — ")[0]?.trim() || request.schedule;
      if (title !== scheduleFilter && request.schedule !== scheduleFilter) return false;
    }
    if (slotFilter !== "all" && request.slotStatus !== slotFilter) {
      return false;
    }
    return true;
  });

  return [...filtered].sort((a, b) => {
    if (slotFilter === "WAITLISTED" && sortOrder === "oldest") {
      const aTime = (a.waitlistedAt ?? a.createdAt).getTime();
      const bTime = (b.waitlistedAt ?? b.createdAt).getTime();
      if (aTime !== bTime) return aTime - bTime;
      return a.id - b.id;
    }

    const aTime = a.createdAt.getTime();
    const bTime = b.createdAt.getTime();
    if (sortOrder === "oldest") {
      if (aTime !== bTime) return aTime - bTime;
      return a.id - b.id;
    }
    if (aTime !== bTime) return bTime - aTime;
    return b.id - a.id;
  });
}
