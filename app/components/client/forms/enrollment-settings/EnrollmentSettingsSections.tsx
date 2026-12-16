import { useState } from "react";
import { LoaderCircle, QrCode, Star } from "lucide-react";
import { ADMIN_INPUT_CLASS } from "@/app/admin/_components/AdminUI";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
  saving,
  savingAction,
  onEdit,
  onToggle,
  onDelete,
  onReorder,
  onSaveBatchStartDate,
}: {
  schedules: Schedule[];
  activeBatch: EnrollmentBatch | null;
  saving: boolean;
  savingAction: string | null;
  onEdit: (schedule: Schedule) => void;
  onToggle: (id: number) => void;
  onDelete: (id: number) => void;
  onReorder: (sourceId: number, targetId: number) => void;
  onSaveBatchStartDate: (batchId: number, startDate: string) => void;
}) {
  const [draftState, setDraftState] = useState<{ batchKey: string; value: string } | null>(null);
  const activeKey = activeBatch ? `${activeBatch.id}:${activeBatch.startDate}` : "";
  const batchStartDate = draftState && draftState.batchKey === activeKey
    ? draftState.value
    : (activeBatch?.startDate ?? "");

  const isDirty = Boolean(activeBatch && batchStartDate !== activeBatch.startDate);
  const isSavingStartDate = savingAction === "batch-start-date";

  return (
    <div>
      {activeBatch && (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            onSaveBatchStartDate(activeBatch.id, batchStartDate);
          }}
          className="flex flex-col gap-3 border-b border-slate-200 bg-slate-50/70 px-5 py-3.5 sm:flex-row sm:items-end sm:justify-between"
        >
          <label className="block flex-1 space-y-1.5 text-xs font-semibold text-slate-700">
            <span>
              Batch start date{" "}
              <span className="font-normal text-slate-500">({activeBatch.name})</span>
            </span>
            <Input
              type="date"
              required
              disabled={saving}
              value={batchStartDate}
              onChange={(event) => setDraftState({ batchKey: activeKey, value: event.target.value })}
              className={`${ADMIN_INPUT_CLASS} h-9 max-w-xs`}
            />
          </label>
          <Button
            type="submit"
            variant="outline"
            size="sm"
            disabled={saving || !isDirty || !batchStartDate}
            className="h-9 shrink-0 border-slate-300 bg-white px-3 text-xs font-semibold text-blue-950 hover:bg-slate-100 disabled:opacity-50"
          >
            {isSavingStartDate ? (
              <>
                <LoaderCircle className="mr-1.5 size-3.5 animate-spin" aria-hidden="true" />
                Saving...
              </>
            ) : (
              "Save start date"
            )}
          </Button>
        </form>
      )}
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
                    {schedule.dayIds.length > 0 && schedule.startTime && schedule.endTime
                      ? `${formatEnrollmentWeekdays(schedule.dayIds)} · ${formatEnrollmentTimeRange(schedule.startTime, schedule.endTime)}`
                      : "Set class days and time"}
                  </p>
                  <EnrollmentStatusBadge active={schedule.active} />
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
          ))}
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
