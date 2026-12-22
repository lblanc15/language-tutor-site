"use client";

import { useMemo, useReducer } from "react";
import { ChevronLeft, ChevronRight, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ADMIN_CARD_CLASS } from "../../_components/AdminUI";
import { SLOT_STATUS_META } from "../../enrollments/slot-meta";
import { PAGE_SIZE, SLOT_LEGEND, SORT_ITEMS } from "./constants";
import {
  EnrollmentRequestsTable,
  type EnrollmentRequestListItem,
} from "./EnrollmentRequestsTable";
import { enrollmentFiltersReducer, filterAndSortEnrollments } from "./helpers";
import type { EnrollmentSortOrder } from "./types";

export function EnrollmentSubmissionsClient({
  requests,
  scheduleNames,
  initialScheduleFilter = "all",
  initialSlotFilter = "all",
  initialSortOrder = "newest",
  emptyMessage,
}: {
  requests: EnrollmentRequestListItem[];
  scheduleNames: string[];
  initialScheduleFilter?: string;
  initialSlotFilter?: string;
  initialSortOrder?: EnrollmentSortOrder;
  emptyMessage: string;
}) {
  const [state, dispatch] = useReducer(enrollmentFiltersReducer, {
    scheduleFilter: initialScheduleFilter,
    slotFilter: initialSlotFilter,
    sortOrder: initialSortOrder,
    page: 1,
  });

  const filteredRequests = useMemo(
    () =>
      filterAndSortEnrollments(requests, {
        scheduleFilter: state.scheduleFilter,
        slotFilter: state.slotFilter,
        sortOrder: state.sortOrder,
      }),
    [requests, state.scheduleFilter, state.slotFilter, state.sortOrder],
  );

  const totalPages = Math.max(1, Math.ceil(filteredRequests.length / PAGE_SIZE));
  const currentPage = Math.min(state.page, totalPages);
  const paginatedRequests = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return filteredRequests.slice(start, start + PAGE_SIZE);
  }, [filteredRequests, currentPage]);

  const hasActiveFilter =
    state.scheduleFilter !== "all" ||
    state.slotFilter !== "all" ||
    state.sortOrder !== "newest";

  const scheduleItems = useMemo(
    () => [
      { value: "all", label: "All schedules" },
      ...scheduleNames.map((name) => ({ value: name, label: name })),
    ],
    [scheduleNames],
  );
  const slotItems = useMemo(
    () => [
      { value: "all", label: "All slot statuses" },
      ...SLOT_LEGEND.map((item) => ({
        value: item.status,
        label: SLOT_STATUS_META[item.status].label,
      })),
    ],
    [],
  );

  return (
    <div className="space-y-4">
      <div className={`${ADMIN_CARD_CLASS} space-y-3 p-4`}>
        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_auto] sm:items-end">
          <div className="flex flex-col gap-1">
            <span className="text-[11px] font-medium leading-4 text-slate-500">Schedule</span>
            <Select
              items={scheduleItems}
              value={state.scheduleFilter}
              onValueChange={(value) => {
                if (typeof value === "string") {
                  dispatch({ type: "SET_SCHEDULE", schedule: value });
                }
              }}
            >
              <SelectTrigger className="!h-9 w-full items-center rounded-lg border border-slate-200 bg-white px-2.5 py-0 text-xs font-normal leading-none text-slate-700 shadow-none focus-visible:border-red-700 focus-visible:ring-2 focus-visible:ring-red-100">
                <SelectValue placeholder="All schedules" />
              </SelectTrigger>
              <SelectContent align="start" className="border border-slate-200 bg-white font-body text-xs">
                {scheduleItems.map((item) => (
                  <SelectItem key={item.value} value={item.value} className="text-xs">
                    {item.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-col gap-1">
            <span className="text-[11px] font-medium leading-4 text-slate-500">Slot status</span>
            <Select
              items={slotItems}
              value={state.slotFilter}
              onValueChange={(value) => {
                if (typeof value === "string") {
                  dispatch({ type: "SET_SLOT_STATUS", slotStatus: value });
                }
              }}
            >
              <SelectTrigger className="!h-9 w-full items-center rounded-lg border border-slate-200 bg-white px-2.5 py-0 text-xs font-normal leading-none text-slate-700 shadow-none focus-visible:border-red-700 focus-visible:ring-2 focus-visible:ring-red-100">
                <SelectValue placeholder="All slot statuses" />
              </SelectTrigger>
              <SelectContent align="start" className="border border-slate-200 bg-white font-body text-xs">
                {slotItems.map((item) => (
                  <SelectItem key={item.value} value={item.value} className="text-xs">
                    {item.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-col gap-1">
            <span className="text-[11px] font-medium leading-4 text-slate-500">Sort by</span>
            <Select
              items={SORT_ITEMS}
              value={state.sortOrder}
              onValueChange={(value) => {
                if (value === "newest" || value === "oldest") {
                  dispatch({ type: "SET_SORT", sortOrder: value });
                }
              }}
            >
              <SelectTrigger className="!h-9 w-full items-center rounded-lg border border-slate-200 bg-white px-2.5 py-0 text-xs font-normal leading-none text-slate-700 shadow-none focus-visible:border-red-700 focus-visible:ring-2 focus-visible:ring-red-100">
                <SelectValue placeholder="Newest first" />
              </SelectTrigger>
              <SelectContent align="start" className="border border-slate-200 bg-white font-body text-xs">
                {SORT_ITEMS.map((item) => (
                  <SelectItem key={item.value} value={item.value} className="text-xs">
                    {item.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {hasActiveFilter && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => dispatch({ type: "RESET" })}
              className="h-9 shrink-0 gap-1.5 rounded-lg border-slate-200 bg-white px-3 text-[11px] font-medium text-slate-700 shadow-none hover:bg-slate-50"
            >
              <RotateCcw className="size-3" aria-hidden="true" />
              Reset
            </Button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-slate-100 pt-3">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Slot Legend
          </span>
          {SLOT_LEGEND.map((item) => {
            const meta = SLOT_STATUS_META[item.status];
            const Icon = meta.icon;
            return (
              <span key={item.status} className="inline-flex items-center gap-1.5 text-[11px] text-slate-500">
                <span
                  aria-hidden="true"
                  className={`inline-flex size-5 items-center justify-center rounded-full border ${meta.pillClass}`}
                >
                  <Icon className="size-3" />
                </span>
                <span className="font-semibold text-slate-700">{meta.label}</span>
                <span>— {item.description}</span>
              </span>
            );
          })}
        </div>
      </div>

      <EnrollmentRequestsTable
        requests={paginatedRequests}
        showPaymentColumn={false}
        emptyMessage={hasActiveFilter ? "No enrollment requests match the selected filters." : emptyMessage}
      />

      {filteredRequests.length > 0 && (
        <div className="flex items-center justify-between px-1">
          <span className="text-xs font-medium text-slate-500">
            Page {currentPage} of {totalPages}
          </span>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={currentPage <= 1}
              onClick={() => dispatch({ type: "SET_PAGE", page: currentPage - 1 })}
              className="h-8 gap-1 rounded-lg border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 shadow-none hover:bg-slate-50 disabled:opacity-50"
            >
              <ChevronLeft className="size-3.5" aria-hidden="true" />
              Previous
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={currentPage >= totalPages}
              onClick={() => dispatch({ type: "SET_PAGE", page: currentPage + 1 })}
              className="h-8 gap-1 rounded-lg border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 shadow-none hover:bg-slate-50 disabled:opacity-50"
            >
              Next
              <ChevronRight className="size-3.5" aria-hidden="true" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
