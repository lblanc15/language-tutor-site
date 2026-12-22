import type { Dispatch } from "react";
import { AdminDialog, AdminDialogFooterActions } from "@/app/admin/_components/AdminDialog";
import { ADMIN_INPUT_CLASS } from "@/app/admin/_components/AdminUI";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { computeInstallmentAmounts } from "@/lib/enrollment/payment-links";
import { enrollmentWeekdays, normalizeEnrollmentDayIds } from "@/lib/settings/enrollment-days";
import { formatTuitionRate } from "@/lib/utils";
import type { EditingItem, EnrollmentSettingsAction } from "./types";

const timeOptions = Array.from({ length: 48 }, (_, index) => {
  const hours = String(Math.floor(index / 2)).padStart(2, "0");
  const minutes = index % 2 === 0 ? "00" : "30";
  return `${hours}:${minutes}`;
});
const timeOptionItems = timeOptions.map((time) => ({ value: time, label: time }));

export function EnrollmentSettingsEditorDialog({
  editingItem,
  saving,
  editingError,
  dispatch,
  onSave,
}: {
  editingItem: EditingItem | null;
  saving: boolean;
  editingError: string;
  dispatch: Dispatch<EnrollmentSettingsAction>;
  onSave: () => void;
}) {
  const title = editingItem?.type === "plan"
    ? `${editingItem.isNew ? "Add" : "Edit"} tuition plan`
    : editingItem?.type === "schedule"
      ? `${editingItem.isNew ? "Add" : "Edit"} class schedule`
      : `${editingItem?.isNew ? "Add" : "Edit"} ${editingItem?.type === "proficiency" ? "Spanish level" : "learning reason"}`;

  const description = editingItem?.type === "plan"
    ? "Set the display name, tuition rate, and number of payments."
    : editingItem?.type === "schedule"
      ? "Choose recurring class days and a start and end time."
      : "Set the option label shown on the enrollment form.";

  const confirmLabel = editingItem?.isNew
    ? editingItem.type === "plan"
      ? "Add plan"
      : editingItem.type === "schedule"
        ? "Add schedule"
        : editingItem.type === "proficiency"
          ? "Add level"
          : "Add reason"
    : "Apply changes";

  return (
    <AdminDialog
      open={editingItem !== null}
      onOpenChange={(open) => {
        if (!open) dispatch({ type: "close-editor" });
      }}
      title={title}
      description={description}
      error={editingError}
      busy={saving}
      size="lg"
      onSubmit={(event) => {
        event.preventDefault();
        onSave();
      }}
      footer={
        <AdminDialogFooterActions
          busy={saving}
          confirmType="submit"
          confirmLabel={confirmLabel}
          busyLabel="Saving..."
          onCancel={() => dispatch({ type: "close-editor" })}
        />
      }
    >
      {editingItem?.type === "plan" && (
        <div className="space-y-5">
          <label className="block space-y-2 text-sm font-semibold text-slate-700">
            Plan name
            <Input
              autoFocus
              maxLength={100}
              disabled={saving}
              value={editingItem.value.name}
              onChange={(event) => dispatch({ type: "update-plan-editor", patch: { name: event.target.value } })}
              placeholder="Enter a plan name"
              className={ADMIN_INPUT_CLASS}
            />
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block space-y-2 text-sm font-semibold text-slate-700">
              Rate <span className="font-normal text-slate-500">(PHP)</span>
              <Input
                type="number"
                min="1"
                disabled={saving}
                value={editingItem.value.rate || ""}
                onChange={(event) => dispatch({ type: "update-plan-editor", patch: { rate: Number(event.target.value) } })}
                placeholder="0"
                className={ADMIN_INPUT_CLASS}
              />
            </label>
            <label className="block space-y-2 text-sm font-semibold text-slate-700">
              Number of payments
              <Input
                type="number"
                min="1"
                max="12"
                disabled={saving}
                value={editingItem.value.numberOfPayments}
                onChange={(event) => {
                  const nextCount = Number(event.target.value);
                  const safeCount = Number.isFinite(nextCount) ? Math.max(1, Math.min(12, nextCount)) : 1;
                  const nextDueSessions = safeCount > 1
                    ? Array.from(
                        { length: safeCount },
                        (_, idx) => editingItem.value.installmentDueSessions[idx] ?? null,
                      )
                    : [];
                  dispatch({
                    type: "update-plan-editor",
                    patch: {
                      numberOfPayments: nextCount,
                      installmentDueSessions: nextDueSessions,
                      ...(nextCount <= 1 ? { downPayment: 0 } : {}),
                    },
                  });
                }}
                className={ADMIN_INPUT_CLASS}
              />
            </label>
          </div>
          {editingItem.value.numberOfPayments > 1 && (
            <div className="space-y-4">
              <label className="block space-y-2 text-sm font-semibold text-slate-700">
                Down payment <span className="font-normal text-slate-500">(PHP)</span>
                <Input
                  type="number"
                  min="0"
                  max="1000000"
                  step="1"
                  disabled={saving}
                  value={editingItem.value.downPayment || ""}
                  onChange={(event) => dispatch({ type: "update-plan-editor", patch: { downPayment: Number(event.target.value) } })}
                  placeholder="0"
                  className={ADMIN_INPUT_CLASS}
                />
              </label>

              <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
                <p className="text-sm font-semibold text-slate-700">
                  Installment payment deadlines{" "}
                  <span className="font-normal text-slate-500">(on or before session)</span>
                </p>
                <div className="grid gap-3 sm:grid-cols-2">
                  {(() => {
                    const amounts = computeInstallmentAmounts(
                      editingItem.value.rate || 0,
                      editingItem.value.downPayment || 0,
                      editingItem.value.numberOfPayments,
                    );
                    return Array.from({ length: editingItem.value.numberOfPayments }, (_, idx) => {
                      const sessionValue = editingItem.value.installmentDueSessions[idx] ?? null;
                      return (
                        <label key={idx} className="block space-y-1.5 text-xs font-semibold text-slate-700">
                          <span className="flex items-center justify-between gap-2">
                            <span>Payment {idx + 1} — Session #</span>
                            {editingItem.value.rate > 0 && (
                              <span className="font-normal text-slate-500">
                                {formatTuitionRate(amounts[idx] ?? 0)}
                              </span>
                            )}
                          </span>
                          <Input
                            type="number"
                            min="1"
                            max="200"
                            step="1"
                            disabled={saving}
                            value={sessionValue ?? ""}
                            onChange={(event) => {
                              const raw = event.target.value.trim();
                              const nextSessions = Array.from(
                                { length: editingItem.value.numberOfPayments },
                                (__, sIdx) => editingItem.value.installmentDueSessions[sIdx] ?? null,
                              );
                              nextSessions[idx] = raw === "" ? null : Number(raw);
                              dispatch({
                                type: "update-plan-editor",
                                patch: { installmentDueSessions: nextSessions },
                              });
                            }}
                            placeholder="e.g. 11"
                            className={ADMIN_INPUT_CLASS}
                          />
                        </label>
                      );
                    });
                  })()}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {editingItem?.type === "schedule" && (
        <div className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_140px]">
            <label className="block space-y-2 text-sm font-semibold text-slate-700">
              Schedule name
              <Input
                autoFocus
                maxLength={150}
                disabled={saving}
                value={editingItem.value.name}
                onChange={(event) => dispatch({ type: "update-schedule-editor", patch: { name: event.target.value } })}
                placeholder="Enter a schedule name"
                className={ADMIN_INPUT_CLASS}
              />
            </label>
            <label className="block space-y-2 text-sm font-semibold text-slate-700">
              Max slots
              <Input
                type="number"
                required
                min="1"
                max="500"
                step="1"
                disabled={saving}
                value={editingItem.value.maxSlots || ""}
                onChange={(event) => dispatch({ type: "update-schedule-editor", patch: { maxSlots: Number(event.target.value) } })}
                placeholder="10"
                className={ADMIN_INPUT_CLASS}
              />
            </label>
          </div>
          <fieldset className="space-y-3">
            <legend className="text-sm font-semibold text-slate-700">Class days</legend>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {enrollmentWeekdays.map((day) => (
                <label key={day.id} className="flex items-center gap-2 text-sm text-slate-700">
                  <Checkbox
                    disabled={saving}
                    checked={editingItem.value.dayIds.includes(day.id)}
                    onCheckedChange={(checked) => {
                      const nextDayIds = checked
                        ? normalizeEnrollmentDayIds([...editingItem.value.dayIds, day.id])
                        : editingItem.value.dayIds.filter((id) => id !== day.id);
                      dispatch({
                        type: "update-schedule-editor",
                        patch: { dayIds: nextDayIds },
                      });
                    }}
                  />
                  {day.label}
                </label>
              ))}
            </div>
          </fieldset>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <span className="block text-sm font-semibold text-slate-700">Start time</span>
              <Select
                required
                disabled={saving}
                items={timeOptionItems}
                value={editingItem.value.startTime || null}
                onValueChange={(value) => {
                  if (typeof value !== "string") return;
                  dispatch({ type: "update-schedule-editor", patch: { startTime: value } });
                }}
              >
                <SelectTrigger className="h-10 w-full border-slate-300 bg-slate-50/50 text-sm focus-visible:border-red-700 focus-visible:ring-2 focus-visible:ring-red-100">
                  <SelectValue placeholder="Choose a start time" />
                </SelectTrigger>
                <SelectContent align="start" className="max-h-60 border border-slate-200 bg-white font-body">
                  {timeOptions.map((time) => (
                    <SelectItem key={time} value={time}>{time}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <span className="block text-sm font-semibold text-slate-700">End time</span>
              <Select
                required
                disabled={saving}
                items={timeOptionItems}
                value={editingItem.value.endTime || null}
                onValueChange={(value) => {
                  if (typeof value !== "string") return;
                  dispatch({ type: "update-schedule-editor", patch: { endTime: value } });
                }}
              >
                <SelectTrigger className="h-10 w-full border-slate-300 bg-slate-50/50 text-sm focus-visible:border-red-700 focus-visible:ring-2 focus-visible:ring-red-100">
                  <SelectValue placeholder="Choose an end time" />
                </SelectTrigger>
                <SelectContent align="start" className="max-h-60 border border-slate-200 bg-white font-body">
                  {timeOptions.map((time) => (
                    <SelectItem key={time} value={time}>{time}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
      )}

      {(editingItem?.type === "proficiency" || editingItem?.type === "learningReason") && (
        <label className="block space-y-2 text-sm font-semibold text-slate-700">
          Option name
          <Input
            autoFocus
            maxLength={150}
            disabled={saving}
            value={editingItem.value.name}
            onChange={(event) => dispatch({ type: "update-option-editor", patch: { name: event.target.value } })}
            placeholder="Enter an option name"
            className={ADMIN_INPUT_CLASS}
          />
        </label>
      )}
    </AdminDialog>
  );
}
