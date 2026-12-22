import { useState } from "react";
import { LoaderCircle, QrCode, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PAYMENT_WINDOW_PRESETS } from "@/lib/enrollment/slot-helpers";
import { formatEnrollmentStartDate, formatEnrollmentTimeRange, formatEnrollmentWeekdays } from "@/lib/settings/enrollment-days";
import { formatTuitionRate } from "@/lib/utils";
import {
  EnrollmentStatusBadge,
  SettingsItemActions,
  SortableSettingsItem,
  SortableSettingsList,
} from "./EnrollmentSettingsLists";
import type { EnrollmentBatch, PaymentMethodSetting, Schedule, TuitionPlan } from "./types";

export function TuitionPlansSettingsSection({
  plans,
  saving,
  savingAction,
  onEdit,
  onToggle,
  onSetFeatured,
  onDelete,
  onReorder,
}: {
  plans: TuitionPlan[];
  saving: boolean;
  savingAction: string | null;
  onEdit: (plan: TuitionPlan) => void;
  onToggle: (id: number) => void;
  onSetFeatured: (id: number) => void;
  onDelete: (id: number) => void;
  onReorder: (sourceId: number, targetId: number) => void;
}) {
  return (
    <SortableSettingsList items={plans} onReorder={onReorder}>
      <ul className="divide-y divide-slate-100" role="radiogroup" aria-label="Featured tuition plan">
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
                  {formatTuitionRate(plan.rate)} · {plan.numberOfPayments} {plan.numberOfPayments === 1 ? "payment" : "payments"}
                  {plan.numberOfPayments > 1 && plan.downPayment > 0
                    ? ` · ${formatTuitionRate(plan.downPayment)} down payment`
                    : ""}
                  {plan.numberOfPayments > 1 && plan.installmentDueSessions.some((s) => s !== null && s > 0)
                    ? ` · Due on or before Session ${plan.installmentDueSessions.filter((s): s is number => s !== null && s > 0).join(", ")}`
                    : ""}
                </p>
                <EnrollmentStatusBadge active={plan.active} />
                {plan.featured && (
                  <span className="inline-flex w-fit items-center gap-1 rounded-full bg-red-50 px-2 py-0.5 text-[10px] font-semibold text-red-800">
                    <Star className="size-2.5 fill-current" aria-hidden="true" />
                    Featured
                  </span>
                )}
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <Button
                type="button"
                role="radio"
                aria-checked={plan.featured}
                variant="ghost"
                size="icon-sm"
                disabled={saving || plan.featured}
                aria-label={plan.featured ? `${plan.name} is featured` : `Set ${plan.name} as featured plan`}
                title={plan.featured ? "Featured plan" : "Set as featured plan"}
                className={plan.featured
                  ? "text-red-800 disabled:opacity-100"
                  : "text-slate-400 hover:bg-red-50 hover:text-red-800"}
                onClick={() => onSetFeatured(plan.id)}
              >
                {savingAction === `plan-feature-${plan.id}`
                  ? <LoaderCircle className="animate-spin" aria-hidden="true" />
                  : <Star className={plan.featured ? "fill-current" : undefined} aria-hidden="true" />}
              </Button>
              <SettingsItemActions
                itemName={plan.name}
                active={plan.active}
                saving={saving}
                savingAction={savingAction}
                toggleActionKey={`plan-toggle-${plan.id}`}
                deleteActionKey={`plan-delete-${plan.id}`}
                toggleTitle={plan.active ? "Active — click to deactivate" : "Inactive — click to activate"}
                editTitle="Edit tuition plan"
                deleteDisabled={plans.length === 1}
                deleteTitle={plans.length === 1 ? "Keep at least one tuition plan" : "Delete tuition plan"}
                onToggle={() => onToggle(plan.id)}
                onEdit={() => onEdit(plan)}
                onDelete={() => onDelete(plan.id)}
              />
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
  activeBatch,
  paymentWindowMinutes,
  slotSummaryByScheduleId,
  saving,
  savingAction,
  onEdit,
  onToggle,
  onDelete,
  onReorder,
  onSaveScheduleSettings,
}: {
  schedules: Schedule[];
  activeBatch: EnrollmentBatch | null;
  paymentWindowMinutes: number;
  slotSummaryByScheduleId: Record<number, { occupied: number; maxSlots: number; waitlisted: number; overCapacity: boolean }>;
  saving: boolean;
  savingAction: string | null;
  onEdit: (schedule: Schedule) => void;
  onToggle: (id: number) => void;
  onDelete: (id: number) => void;
  onReorder: (sourceId: number, targetId: number) => void;
  onSaveScheduleSettings: (updates: {
    batchStartDate?: { batchId: number; startDate: string };
    paymentWindowMinutes?: number;
  }) => void;
}) {
  const [draftState, setDraftState] = useState<{ batchKey: string; value: string } | null>(null);
  const [windowDraft, setWindowDraft] = useState<{ base: number; value: number } | null>(null);
  const activeKey = activeBatch ? `${activeBatch.id}:${activeBatch.startDate}` : "";
  const batchStartDate = draftState && draftState.batchKey === activeKey
    ? draftState.value
    : (activeBatch?.startDate ?? "");
  const selectedWindowMinutes = windowDraft && windowDraft.base === paymentWindowMinutes
    ? windowDraft.value
    : paymentWindowMinutes;

  const isStartDateDirty = Boolean(activeBatch && batchStartDate !== activeBatch.startDate);
  const isStartDateValid = !activeBatch || Boolean(batchStartDate);
  const isWindowDirty = selectedWindowMinutes !== paymentWindowMinutes;

  const isDirty = isStartDateDirty || isWindowDirty;
  const isValid = isStartDateValid;
  const isSavingBar = savingAction === "schedule-general-settings" || savingAction === "batch-start-date" || savingAction === "slot-window-minutes";

  const presetItems = PAYMENT_WINDOW_PRESETS.map((preset) => ({
    value: String(preset.minutes),
    label: preset.label,
  }));

  return (
    <div>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (!isDirty || !isValid) return;
          onSaveScheduleSettings({
            ...(activeBatch && isStartDateDirty
              ? { batchStartDate: { batchId: activeBatch.id, startDate: batchStartDate } }
              : {}),
            ...(isWindowDirty ? { paymentWindowMinutes: selectedWindowMinutes } : {}),
          });
        }}
        className="border-b border-slate-200 bg-slate-50/70 px-5 py-3"
      >
        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] sm:items-end">
          {activeBatch && (
            <label className="flex flex-col gap-1">
              <span className="text-[11px] font-medium leading-4 text-slate-500">
                Batch start date{" "}
                <span className="text-slate-400">({activeBatch.name})</span>
              </span>
              <Input
                type="date"
                required
                disabled={saving}
                value={batchStartDate}
                onChange={(event) => setDraftState({ batchKey: activeKey, value: event.target.value })}
                className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-0 text-xs font-normal leading-9 text-slate-700 shadow-none transition-colors focus-visible:border-red-700 focus-visible:ring-2 focus-visible:ring-red-100"
              />
            </label>
          )}
          <div className="flex flex-col gap-1">
            <span className="text-[11px] font-medium leading-4 text-slate-500">
              Payment deadline{" "}
              <span className="text-slate-400">(duration to hold slot)</span>
            </span>
            <Select
              disabled={saving}
              items={presetItems}
              value={String(selectedWindowMinutes)}
              onValueChange={(value) => {
                if (typeof value !== "string") return;
                setWindowDraft({ base: paymentWindowMinutes, value: Number(value) });
              }}
            >
              <SelectTrigger className="!h-9 w-full items-center rounded-lg border border-slate-200 bg-white px-2.5 py-0 text-xs font-normal leading-none text-slate-700 shadow-none transition-colors focus-visible:border-red-700 focus-visible:ring-2 focus-visible:ring-red-100">
                <SelectValue placeholder="Choose duration" />
              </SelectTrigger>
              <SelectContent align="start" className="border border-slate-200 bg-white font-body text-xs">
                {PAYMENT_WINDOW_PRESETS.map((preset) => (
                  <SelectItem key={preset.minutes} value={String(preset.minutes)} className="text-xs">
                    {preset.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Button
            type="submit"
            variant="outline"
            size="sm"
            disabled={saving || !isDirty || !isValid}
            className="h-9 shrink-0 rounded-lg border-slate-200 bg-white px-3.5 text-[11px] font-medium text-slate-700 shadow-none hover:bg-slate-100 hover:text-blue-950 disabled:opacity-50"
          >
            {isSavingBar ? (
              <>
                <LoaderCircle className="mr-1.5 size-3 animate-spin" aria-hidden="true" />
                Saving...
              </>
            ) : (
              "Save changes"
            )}
          </Button>
        </div>
      </form>
      <SortableSettingsList items={schedules} onReorder={onReorder}>
        <ul className="divide-y divide-slate-100">
          {schedules.map((schedule) => {
            const summary = slotSummaryByScheduleId[schedule.id];
            return (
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
                    {schedule.dayIds.length > 0 && schedule.startTime && schedule.endTime
                      ? `${formatEnrollmentWeekdays(schedule.dayIds)} · ${formatEnrollmentTimeRange(schedule.startTime, schedule.endTime)}`
                      : "Set class days and time"}
                  </p>
                  <EnrollmentStatusBadge active={schedule.active} />
                  <span
                    className={`inline-flex w-fit rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      summary?.overCapacity
                        ? "bg-red-50 text-red-800"
                        : summary && summary.waitlisted > 0
                          ? "bg-amber-50 text-amber-800"
                          : "bg-blue-50 text-blue-900"
                    }`}
                  >
                    {summary
                      ? `${summary.occupied} / ${schedule.maxSlots} slots${summary.waitlisted > 0 ? ` · ${summary.waitlisted} waitlisted` : ""}${summary.overCapacity ? " (over)" : ""}`
                      : `Max ${schedule.maxSlots} slots`}
                  </span>
                </div>
              </div>
              <SettingsItemActions
                itemName={schedule.name}
                active={schedule.active}
                saving={saving}
                savingAction={savingAction}
                toggleActionKey={`schedule-toggle-${schedule.id}`}
                deleteActionKey={`schedule-delete-${schedule.id}`}
                toggleDisabled={schedule.dayIds.length === 0 || !schedule.startTime || !schedule.endTime}
                toggleTitle={schedule.active ? "Active — click to deactivate" : "Inactive — click to activate"}
                editTitle="Edit class schedule"
                deleteDisabled={schedules.length === 1}
                deleteTitle={schedules.length === 1 ? "Keep at least one class schedule" : "Delete schedule"}
                onToggle={() => onToggle(schedule.id)}
                onEdit={() => onEdit(schedule)}
                onDelete={() => onDelete(schedule.id)}
              />
            </SortableSettingsItem>
            );
          })}
          {schedules.length === 0 && (
            <li className="px-5 py-6 text-center text-sm text-slate-500">No schedules yet. Use the add button to create one.</li>
          )}
        </ul>
      </SortableSettingsList>
    </div>
  );
}

export function EnrollmentBatchesSettingsSection({
  batches,
  saving,
  savingAction,
  onActivate,
  onEdit,
  onDelete,
}: {
  batches: EnrollmentBatch[];
  saving: boolean;
  savingAction: string | null;
  onActivate: (id: number) => void;
  onEdit: (batch: EnrollmentBatch) => void;
  onDelete: (batch: EnrollmentBatch) => void;
}) {
  return (
    <div>
      <p className="border-b border-slate-100 px-5 py-3.5 text-xs leading-relaxed text-slate-500">
        Choose which batch appears on new enrollment requests. Existing requests keep their original batch.
      </p>
      <ul className="divide-y divide-slate-100">
        {batches.map((batch) => (
          <li key={batch.id} className="flex items-center justify-between gap-4 px-5 py-3.5 transition-colors hover:bg-slate-50/70">
            <div className="min-w-0">
              <p className="break-words font-semibold text-blue-950">{batch.name}</p>
              <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
                <EnrollmentStatusBadge active={batch.active} />
                {batch.startDate && (
                  <span className="text-xs text-slate-500">
                    Starts {formatEnrollmentStartDate(batch.startDate)}
                  </span>
                )}
              </div>
            </div>
            <SettingsItemActions
              itemName={batch.name}
              active={batch.active}
              saving={saving}
              savingAction={savingAction}
              toggleActionKey={`batch-activate-${batch.id}`}
              deleteActionKey={`batch-delete-${batch.id}`}
              toggleDisabled={batch.active}
              toggleAriaLabel={batch.active ? `${batch.name} is active` : `Set ${batch.name} as active`}
              toggleTitle={batch.active ? "Active batch" : "Set as active batch"}
              editTitle="Edit batch"
              deleteTitle="Delete batch"
              showDelete={!batch.active}
              onToggle={() => onActivate(batch.id)}
              onEdit={() => onEdit(batch)}
              onDelete={() => onDelete(batch)}
            />
          </li>
        ))}
        {batches.length === 0 && (
          <li className="px-5 py-6 text-center text-sm text-slate-500">No batches yet. Add one above.</li>
        )}
      </ul>
    </div>
  );
}

export function PaymentMethodsSettingsSection({
  methods,
  saving,
  savingAction,
  onToggle,
  onEdit,
  onDelete,
}: {
  methods: PaymentMethodSetting[];
  saving: boolean;
  savingAction: string | null;
  onToggle: (method: PaymentMethodSetting) => void;
  onEdit: (method: PaymentMethodSetting) => void;
  onDelete: (method: PaymentMethodSetting) => void;
}) {
  return (
    <ul className="divide-y divide-slate-100">
      {methods.map((method) => (
        <li key={method.id} className="flex items-center justify-between gap-4 px-5 py-3.5 transition-colors hover:bg-slate-50/70">
          <div className="flex min-w-0 items-center gap-3.5">
            <div className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
              {method.qrCodeUrl ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={method.qrCodeUrl}
                    alt={`${method.name} QR code`}
                    className="size-full object-contain"
                  />
                </>
              ) : (
                <QrCode className="size-4 text-slate-400" aria-hidden="true" />
              )}
            </div>
            <div className="min-w-0">
              <p className="break-words font-semibold text-blue-950">{method.name}</p>
              <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
                <EnrollmentStatusBadge active={method.active} />
                <span className="text-xs text-slate-500">
                  {method.qrs.length > 0
                    ? `${method.qrs.length} QR ${method.qrs.length === 1 ? "code" : "codes"} uploaded`
                    : method.hasQrCode
                      ? "1 QR code uploaded"
                      : "No QR codes"}
                </span>
              </div>
            </div>
          </div>
          <SettingsItemActions
            itemName={method.name}
            active={method.active}
            saving={saving}
            savingAction={savingAction}
            toggleActionKey={`payment-method-toggle-${method.id}`}
            deleteActionKey={`payment-method-delete-${method.id}`}
            toggleTitle={method.active ? "Active — click to deactivate" : "Inactive — click to activate"}
            editTitle="Edit payment method"
            deleteTitle="Delete payment method"
            onToggle={() => onToggle(method)}
            onEdit={() => onEdit(method)}
            onDelete={() => onDelete(method)}
          />
        </li>
      ))}
      {methods.length === 0 && (
        <li className="px-5 py-6 text-center text-sm text-slate-500">No payment methods yet. Add one above.</li>
      )}
    </ul>
  );
}
