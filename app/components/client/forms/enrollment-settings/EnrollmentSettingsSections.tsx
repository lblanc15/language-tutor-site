import { Circle, CircleCheck, LoaderCircle, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatEnrollmentTimeRange, formatEnrollmentWeekdays } from "@/lib/settings/enrollment-days";
import { EnrollmentStatusBadge, SortableSettingsItem, SortableSettingsList } from "./EnrollmentSettingsLists";
import type { EnrollmentBatch, Schedule, TuitionPlan } from "./types";

export function TuitionPlansSettingsSection({
  plans,
  saving,
  savingAction,
  onEdit,
  onToggle,
  onDelete,
  onReorder,
}: {
  plans: TuitionPlan[];
  saving: boolean;
  savingAction: string | null;
  onEdit: (plan: TuitionPlan) => void;
  onToggle: (id: number) => void;
  onDelete: (id: number) => void;
  onReorder: (sourceId: number, targetId: number) => void;
}) {
  return (
    <SortableSettingsList items={plans} onReorder={onReorder}>
      <ul className="divide-y divide-slate-100">
        {plans.map((plan) => (
          <SortableSettingsItem
            key={plan.id}
            section="tuition"
            itemId={plan.id}
            itemName={plan.name}
            saving={saving}
            savingAction={savingAction}
          >
            <div className="min-w-0 flex-1">
              <p className="break-words font-semibold text-blue-950">{plan.name}</p>
              <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
                <p className="break-words text-xs text-slate-600">
                  PHP {plan.rate.toLocaleString("en-PH")} · {plan.numberOfPayments} {plan.numberOfPayments === 1 ? "payment" : "payments"}
                </p>
                <EnrollmentStatusBadge active={plan.active} />
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-0">
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                disabled={saving}
                aria-label={`${plan.active ? "Deactivate" : "Activate"} ${plan.name}`}
                aria-pressed={plan.active}
                title={plan.active ? "Active — click to deactivate" : "Inactive — click to activate"}
                className={plan.active ? "text-emerald-700 hover:bg-emerald-50" : "text-slate-400 hover:bg-slate-100"}
                onClick={() => onToggle(plan.id)}
              >
                {savingAction === `plan-toggle-${plan.id}`
                  ? <LoaderCircle className="animate-spin" aria-hidden="true" />
                  : plan.active ? <CircleCheck aria-hidden="true" /> : <Circle aria-hidden="true" />}
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                disabled={saving}
                aria-label={`Edit ${plan.name}`}
                title="Edit tuition plan"
                className="text-blue-950 hover:bg-blue-50"
                onClick={() => onEdit(plan)}
              >
                <Pencil aria-hidden="true" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                disabled={saving || plans.length === 1}
                aria-label={`Delete ${plan.name}`}
                title={plans.length === 1 ? "Keep at least one tuition plan" : "Delete tuition plan"}
                className="text-slate-500 hover:bg-red-50 hover:text-red-800"
                onClick={() => onDelete(plan.id)}
              >
                {savingAction === `plan-delete-${plan.id}`
                  ? <LoaderCircle className="animate-spin" aria-hidden="true" />
                  : <Trash2 aria-hidden="true" />}
              </Button>
            </div>
          </SortableSettingsItem>
        ))}
        {plans.length === 0 && (
          <li className="px-5 py-6 text-center text-sm text-slate-500">No tuition plans yet. Use the add button to create one.</li>
        )}
      </ul>
    </SortableSettingsList>
  );
}

export function SchedulesSettingsSection({
  schedules,
  saving,
  savingAction,
  onEdit,
  onToggle,
  onDelete,
  onReorder,
}: {
  schedules: Schedule[];
  saving: boolean;
  savingAction: string | null;
  onEdit: (schedule: Schedule) => void;
  onToggle: (id: number) => void;
  onDelete: (id: number) => void;
  onReorder: (sourceId: number, targetId: number) => void;
}) {
  return (
    <SortableSettingsList items={schedules} onReorder={onReorder}>
      <ul className="divide-y divide-slate-100">
        {schedules.map((schedule) => (
          <SortableSettingsItem
            key={schedule.id}
            section="schedules"
            itemId={schedule.id}
            itemName={schedule.name}
            saving={saving}
            savingAction={savingAction}
          >
            <div className="min-w-0 flex-1">
              <p className="break-words font-semibold text-blue-950">{schedule.name}</p>
              <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
                <p className="break-words text-xs text-slate-600">
                  {schedule.days > 0 && schedule.startTime && schedule.endTime
                    ? `${formatEnrollmentWeekdays(schedule.days)} · ${formatEnrollmentTimeRange(schedule.startTime, schedule.endTime)}`
                    : "Set class days and time"}
                </p>
                <EnrollmentStatusBadge active={schedule.active} />
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-0">
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                disabled={saving || schedule.days === 0 || !schedule.startTime || !schedule.endTime}
                aria-label={`${schedule.active ? "Deactivate" : "Activate"} ${schedule.name}`}
                aria-pressed={schedule.active}
                title={schedule.active ? "Active — click to deactivate" : "Inactive — click to activate"}
                className={schedule.active ? "text-emerald-700 hover:bg-emerald-50" : "text-slate-400 hover:bg-slate-100"}
                onClick={() => onToggle(schedule.id)}
              >
                {savingAction === `schedule-toggle-${schedule.id}`
                  ? <LoaderCircle className="animate-spin" aria-hidden="true" />
                  : schedule.active ? <CircleCheck aria-hidden="true" /> : <Circle aria-hidden="true" />}
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                disabled={saving}
                aria-label={`Edit ${schedule.name}`}
                title="Edit class schedule"
                className="text-blue-950 hover:bg-blue-50"
                onClick={() => onEdit(schedule)}
              >
                <Pencil aria-hidden="true" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                disabled={saving || schedules.length === 1}
                aria-label={`Delete ${schedule.name}`}
                title={schedules.length === 1 ? "Keep at least one class schedule" : "Delete schedule"}
                className="text-slate-500 hover:bg-red-50 hover:text-red-800"
                onClick={() => onDelete(schedule.id)}
              >
                {savingAction === `schedule-delete-${schedule.id}`
                  ? <LoaderCircle className="animate-spin" aria-hidden="true" />
                  : <Trash2 aria-hidden="true" />}
              </Button>
            </div>
          </SortableSettingsItem>
        ))}
        {schedules.length === 0 && (
          <li className="px-5 py-6 text-center text-sm text-slate-500">No schedules yet. Use the add button to create one.</li>
        )}
      </ul>
    </SortableSettingsList>
  );
}

export function EnrollmentBatchesSettingsSection({
  batches,
  saving,
  onActivate,
  onEdit,
  onDelete,
}: {
  batches: EnrollmentBatch[];
  saving: boolean;
  onActivate: (id: number) => void;
  onEdit: (batch: EnrollmentBatch) => void;
  onDelete: (batch: EnrollmentBatch) => void;
}) {
  return (
    <div className="p-5">
      <p className="text-xs leading-relaxed text-slate-500">
        Choose which batch appears on new enrollment requests. Existing requests keep their original batch.
      </p>
      <ul className="mt-4 divide-y divide-slate-100 rounded-lg border border-slate-200">
        {batches.map((batch) => (
          <li key={batch.id} className="flex items-center justify-between gap-4 px-4 py-3">
            <div className="min-w-0">
              <p className="break-words font-semibold text-blue-950">{batch.name}</p>
              <div className="mt-1">
                <EnrollmentStatusBadge active={batch.active} />
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-0">
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                disabled={saving || batch.active}
                aria-pressed={batch.active}
                aria-label={batch.active ? `${batch.name} is active` : `Set ${batch.name} as active`}
                title={batch.active ? "Active batch" : "Set as active batch"}
                className={batch.active ? "text-emerald-700" : "text-slate-400 hover:bg-emerald-50 hover:text-emerald-700"}
                onClick={() => onActivate(batch.id)}
              >
                {batch.active
                  ? <CircleCheck aria-hidden="true" />
                  : <Circle aria-hidden="true" />}
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                disabled={saving}
                aria-label={`Edit ${batch.name}`}
                title="Edit batch"
                className="text-blue-950 hover:bg-blue-50"
                onClick={() => onEdit(batch)}
              >
                <Pencil aria-hidden="true" />
              </Button>
              {!batch.active && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  disabled={saving}
                  aria-label={`Delete ${batch.name}`}
                  title="Delete batch"
                  className="text-red-700 hover:bg-red-50"
                  onClick={() => onDelete(batch)}
                >
                  <Trash2 aria-hidden="true" />
                </Button>
              )}
            </div>
          </li>
        ))}
        {batches.length === 0 && (
          <li className="px-4 py-6 text-center text-sm text-slate-500">No batches yet. Add one above.</li>
        )}
      </ul>
    </div>
  );
}
