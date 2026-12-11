import type { Dispatch } from "react";
import { LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { enrollmentWeekdays } from "@/lib/settings/enrollment-days";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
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
  return (
    <Dialog
      open={editingItem !== null}
      onOpenChange={(open) => {
        if (!open && !saving) {
          dispatch({ type: "close-editor" });
        }
      }}
    >
      <DialogContent className="w-full border border-slate-200 bg-white p-0 font-body sm:max-w-xl">
        <div className="border-b border-slate-200 px-6 pb-5 pr-12 pt-6 sm:px-7 sm:pr-14">
          <DialogHeader>
            <DialogTitle className="font-heading text-lg font-bold text-blue-950">
              {editingItem?.type === "plan"
                ? `${editingItem.isNew ? "Add" : "Edit"} tuition plan`
                : editingItem?.type === "schedule"
                  ? `${editingItem.isNew ? "Add" : "Edit"} class schedule`
                  : `${editingItem?.isNew ? "Add" : "Edit"} ${editingItem?.type === "proficiency" ? "Spanish level" : "learning reason"}`}
            </DialogTitle>
            <DialogDescription className="text-sm leading-relaxed text-slate-600">
              {editingItem?.type === "plan"
                ? "Set the display name, tuition rate, and number of payments."
                : editingItem?.type === "schedule"
                  ? "Choose recurring class days and a start and end time."
                  : "Set the option label shown on the enrollment form."}
            </DialogDescription>
          </DialogHeader>
        </div>

        {editingItem?.type === "plan" && (
          <div className="space-y-5 px-6 py-6 sm:px-7">
            <label className="block space-y-2 text-sm font-semibold text-slate-700">
              Plan name
              <Input
                autoFocus
                disabled={saving}
                value={editingItem.value.name}
                onChange={(event) => dispatch({ type: "update-plan-editor", patch: { name: event.target.value } })}
                placeholder="Enter a plan name"
                className="h-10 border-slate-300 bg-slate-50/50 text-sm focus:border-red-700 focus:ring-red-100"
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
                  className="h-10 border-slate-300 bg-slate-50/50 text-sm focus:border-red-700 focus:ring-red-100"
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
                  onChange={(event) => dispatch({ type: "update-plan-editor", patch: { numberOfPayments: Number(event.target.value) } })}
                  className="h-10 border-slate-300 bg-slate-50/50 text-sm focus:border-red-700 focus:ring-red-100"
                />
              </label>
            </div>
          </div>
        )}

        {editingItem?.type === "schedule" && (
          <div className="space-y-5 px-6 py-6 sm:px-7">
            <label className="block space-y-2 text-sm font-semibold text-slate-700">
              Schedule name
              <Input
                autoFocus
                disabled={saving}
                value={editingItem.value.name}
                onChange={(event) => dispatch({ type: "update-schedule-editor", patch: { name: event.target.value } })}
                placeholder="Enter a schedule name"
                className="h-10 border-slate-300 bg-slate-50/50 text-sm focus:border-red-700 focus:ring-red-100"
              />
            </label>
            <fieldset className="space-y-3">
              <legend className="text-sm font-semibold text-slate-700">Class days</legend>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {enrollmentWeekdays.map((day) => (
                  <label key={day.value} className="flex items-center gap-2 text-sm text-slate-700">
                    <Checkbox
                      disabled={saving}
                      checked={(editingItem.value.days & day.value) !== 0}
                      onCheckedChange={(checked) => dispatch({
                        type: "update-schedule-editor",
                        patch: { days: checked ? editingItem.value.days | day.value : editingItem.value.days & ~day.value },
                      })}
                    />
                    {day.label}
                  </label>
                ))}
              </div>
            </fieldset>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block space-y-2 text-sm font-semibold text-slate-700">
                Start time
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
                  <SelectTrigger className="h-10 w-full border-slate-300 bg-slate-50/50 focus-visible:border-red-700 focus-visible:ring-red-100">
                    <SelectValue placeholder="Choose a start time" />
                  </SelectTrigger>
                  <SelectContent align="start" className="max-h-60 border border-slate-200 bg-white font-body">
                    {timeOptions.map((time) => (
                      <SelectItem key={time} value={time}>{time}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </label>
              <label className="block space-y-2 text-sm font-semibold text-slate-700">
                End time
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
                  <SelectTrigger className="h-10 w-full border-slate-300 bg-slate-50/50 focus-visible:border-red-700 focus-visible:ring-red-100">
                    <SelectValue placeholder="Choose an end time" />
                  </SelectTrigger>
                  <SelectContent align="start" className="max-h-60 border border-slate-200 bg-white font-body">
                    {timeOptions.map((time) => (
                      <SelectItem key={time} value={time}>{time}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </label>
            </div>
          </div>
        )}

        {(editingItem?.type === "proficiency" || editingItem?.type === "learningReason") && (
          <div className="px-6 py-6 sm:px-7">
            <label className="block space-y-2 text-sm font-semibold text-slate-700">
              Option name
              <Input
                autoFocus
                maxLength={150}
                disabled={saving}
                value={editingItem.value.name}
                onChange={(event) => dispatch({ type: "update-option-editor", patch: { name: event.target.value } })}
                placeholder="Enter an option name"
                className="h-10 border-slate-300 bg-slate-50/50 text-sm focus:border-red-700 focus:ring-red-100"
              />
            </label>
          </div>
        )}

        {editingError && (
          <p role="alert" className="px-6 pb-4 text-sm font-medium text-red-800">{editingError}</p>
        )}
        <DialogFooter className="mx-0 mb-0 mt-0 rounded-b-xl border-t border-slate-200 bg-slate-50 px-6 py-4 sm:px-7">
          <Button type="button" disabled={saving} variant="outline" className="border-red-800 text-red-800 hover:bg-red-50 hover:text-red-900 disabled:opacity-100" onClick={() => dispatch({ type: "close-editor" })}>Cancel</Button>
          <Button type="button" disabled={saving} className="bg-red-800 text-white hover:bg-red-900 disabled:opacity-100" onClick={onSave}>
            {saving && <LoaderCircle size={16} className="animate-spin" aria-hidden="true" />}
            {saving ? "Saving..." : editingItem?.isNew
              ? editingItem.type === "plan"
                ? "Add plan"
                : editingItem.type === "schedule"
                  ? "Add schedule"
                  : editingItem.type === "proficiency"
                    ? "Add level"
                    : "Add reason"
              : "Apply changes"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
