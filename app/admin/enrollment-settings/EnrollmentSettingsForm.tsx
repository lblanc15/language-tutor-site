"use client";

import { useRouter } from "next/navigation";
import { useReducer, type FormEvent, type ReactNode } from "react";
import { BadgeDollarSign, CalendarDays, Check, Circle, CircleCheck, GraduationCap, Pencil, Plus, Target, Trash2 } from "lucide-react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import { enrollmentWeekdays, formatEnrollmentTimeRange, formatEnrollmentWeekdays } from "@/lib/settings/enrollment-days";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

type TuitionPlan = {
  id: number;
  name: string;
  rate: number;
  numberOfPayments: number;
  active: boolean;
  sortOrder: number;
};

type Schedule = {
  id: number;
  name: string;
  days: number;
  startTime: string;
  endTime: string;
  active: boolean;
  sortOrder: number;
};

type ChoiceOption = {
  id: number;
  name: string;
  active: boolean;
  sortOrder: number;
};

type ChoiceCategory = "proficiency" | "learningReason";

type EditingItem =
  | { type: "plan"; isNew: boolean; value: TuitionPlan }
  | { type: "schedule"; isNew: boolean; value: Schedule }
  | { type: ChoiceCategory; isNew: boolean; value: ChoiceOption };

const timeOptions = Array.from({ length: 48 }, (_, index) => {
  const hours = String(Math.floor(index / 2)).padStart(2, "0");
  const minutes = index % 2 === 0 ? "00" : "30";
  return `${hours}:${minutes}`;
});
const timeOptionItems = timeOptions.map((time) => ({ value: time, label: time }));

type EnrollmentSettingsState = {
  tuitionPlans: TuitionPlan[];
  schedules: Schedule[];
  proficiencyLevels: ChoiceOption[];
  learningReasons: ChoiceOption[];
  saving: boolean;
  error: string;
  success: string;
  editingItem: EditingItem | null;
  editingError: string;
};

type EnrollmentSettingsAction =
  | { type: "open-editor"; item: EditingItem }
  | { type: "close-editor" }
  | { type: "editor-error"; error: string }
  | { type: "update-plan-editor"; patch: Partial<Pick<TuitionPlan, "name" | "rate" | "numberOfPayments">> }
  | { type: "update-schedule-editor"; patch: Partial<Pick<Schedule, "name" | "days" | "startTime" | "endTime">> }
  | { type: "update-option-editor"; patch: Partial<Pick<ChoiceOption, "name">> }
  | { type: "save-plan"; item: TuitionPlan; isNew: boolean }
  | { type: "save-schedule"; item: Schedule; isNew: boolean }
  | { type: "save-option"; category: ChoiceCategory; item: ChoiceOption; isNew: boolean }
  | { type: "toggle-plan"; id: number }
  | { type: "toggle-schedule"; id: number }
  | { type: "toggle-option"; category: ChoiceCategory; id: number }
  | { type: "delete-plan"; id: number }
  | { type: "delete-schedule"; id: number }
  | { type: "delete-option"; category: ChoiceCategory; id: number }
  | { type: "request-start" }
  | { type: "request-fail"; error: string }
  | { type: "request-success" };

function enrollmentSettingsReducer(
  state: EnrollmentSettingsState,
  action: EnrollmentSettingsAction,
): EnrollmentSettingsState {
  switch (action.type) {
    case "open-editor":
      return { ...state, editingItem: action.item, editingError: "" };
    case "close-editor":
      return { ...state, editingItem: null, editingError: "" };
    case "editor-error":
      return { ...state, editingError: action.error };
    case "update-plan-editor":
      return state.editingItem?.type === "plan"
        ? { ...state, editingItem: { ...state.editingItem, value: { ...state.editingItem.value, ...action.patch } } }
        : state;
    case "update-schedule-editor":
      return state.editingItem?.type === "schedule"
        ? { ...state, editingItem: { ...state.editingItem, value: { ...state.editingItem.value, ...action.patch } } }
        : state;
    case "update-option-editor":
      return state.editingItem?.type === "proficiency" || state.editingItem?.type === "learningReason"
        ? { ...state, editingItem: { ...state.editingItem, value: { ...state.editingItem.value, ...action.patch } } }
        : state;
    case "save-plan":
      return {
        ...state,
        tuitionPlans: action.isNew
          ? [...state.tuitionPlans, action.item]
          : state.tuitionPlans.map((plan) => plan.id === action.item.id ? action.item : plan),
        editingItem: null,
        editingError: "",
      };
    case "save-schedule":
      return {
        ...state,
        schedules: action.isNew
          ? [...state.schedules, action.item]
          : state.schedules.map((schedule) => schedule.id === action.item.id ? action.item : schedule),
        editingItem: null,
        editingError: "",
      };
    case "save-option": {
      const property = action.category === "proficiency" ? "proficiencyLevels" : "learningReasons";
      const options = state[property];
      return {
        ...state,
        [property]: action.isNew
          ? [...options, action.item]
          : options.map((option) => option.id === action.item.id ? action.item : option),
        editingItem: null,
        editingError: "",
      };
    }
    case "toggle-plan":
      return {
        ...state,
        tuitionPlans: state.tuitionPlans.map((plan) =>
          plan.id === action.id ? { ...plan, active: !plan.active } : plan),
      };
    case "toggle-schedule":
      return {
        ...state,
        schedules: state.schedules.map((schedule) =>
          schedule.id === action.id ? { ...schedule, active: !schedule.active } : schedule),
      };
    case "toggle-option": {
      const property = action.category === "proficiency" ? "proficiencyLevels" : "learningReasons";
      const options = state[property];
      const selectedOption = options.find((option) => option.id === action.id);
      if (selectedOption?.active && options.filter((option) => option.active).length === 1) {
        return state;
      }
      return {
        ...state,
        [property]: options.map((option) =>
          option.id === action.id ? { ...option, active: !option.active } : option),
      };
    }
    case "delete-plan":
      return { ...state, tuitionPlans: state.tuitionPlans.filter((plan) => plan.id !== action.id) };
    case "delete-schedule":
      return { ...state, schedules: state.schedules.filter((schedule) => schedule.id !== action.id) };
    case "delete-option": {
      const property = action.category === "proficiency" ? "proficiencyLevels" : "learningReasons";
      const options = state[property];
      const selectedOption = options.find((option) => option.id === action.id);
      if (selectedOption?.active && options.filter((option) => option.active).length === 1) {
        return state;
      }
      return { ...state, [property]: options.filter((option) => option.id !== action.id) };
    }
    case "request-start":
      return { ...state, saving: true, error: "", success: "" };
    case "request-fail":
      return { ...state, saving: false, error: action.error };
    case "request-success":
      return { ...state, saving: false, success: "Enrollment settings saved." };
    default:
      return state;
  }
}

function OptionSettingsSection({
  value,
  title,
  description,
  icon,
  options,
  onAdd,
  onEdit,
  onToggle,
  onDelete,
}: {
  value: string;
  title: string;
  description: string;
  icon: ReactNode;
  options: ChoiceOption[];
  onAdd: () => void;
  onEdit: (option: ChoiceOption) => void;
  onToggle: (id: number) => void;
  onDelete: (id: number) => void;
}) {
  const activeCount = options.filter((option) => option.active).length;

  return (
    <AccordionItem value={value} className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="flex items-center gap-4 bg-white px-5 py-3 sm:px-6 sm:py-4">
        <AccordionTrigger className="min-w-0 px-0 py-2 hover:font-medium [&>svg[data-slot=accordion-trigger-icon]]:hidden">
          <span className="flex min-w-0 items-center gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-red-50 text-red-800">
              {icon}
            </span>
            <span className="min-w-0 text-left">
              <span className="block font-heading text-base font-bold leading-6 text-blue-950">{title}</span>
              <span className="mt-0.5 block text-sm leading-5 text-slate-500">{description}</span>
              <span className="mt-1 block text-[11px] font-semibold text-emerald-700">{activeCount} active</span>
            </span>
          </span>
        </AccordionTrigger>
        <Button
          type="button"
          size="icon"
          aria-label={`Add ${title.toLowerCase()} option`}
          title={`Add ${title.toLowerCase()} option`}
          className="size-10 shrink-0 rounded-full bg-red-800 text-white shadow-md ring-4 ring-red-50 transition hover:scale-105 hover:bg-red-900"
          onClick={onAdd}
        >
          <Plus aria-hidden="true" />
        </Button>
      </div>
      <AccordionContent className="border-t border-slate-200">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[400px] border-collapse text-left text-sm">
            <caption className="sr-only">{title}</caption>
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th scope="col" className="px-5 py-3 sm:px-6">Option</th>
                <th scope="col" className="px-4 py-3">Status</th>
                <th scope="col" className="px-5 py-3 text-right sm:px-6">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {options.map((option) => {
                const isLastActiveOption = option.active && activeCount === 1;
                return (
                  <tr key={option.id} className="transition-colors hover:bg-slate-50/70">
                    <th scope="row" className="px-5 py-4 font-semibold text-blue-950 sm:px-6">{option.name}</th>
                    <td className="px-4 py-4 text-slate-700">{option.active ? "Active" : "Inactive"}</td>
                    <td className="px-5 py-3 sm:px-6">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          disabled={isLastActiveOption}
                          aria-label={`${option.active ? "Deactivate" : "Activate"} ${option.name}`}
                          aria-pressed={option.active}
                          title={isLastActiveOption ? "Keep at least one active option" : option.active ? "Active — click to deactivate" : "Inactive — click to activate"}
                          className={option.active ? "text-emerald-700 hover:bg-emerald-50" : "text-slate-400 hover:bg-slate-100"}
                          onClick={() => onToggle(option.id)}
                        >
                          {option.active ? <CircleCheck aria-hidden="true" /> : <Circle aria-hidden="true" />}
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Edit ${option.name}`}
                          title={`Edit ${title.toLowerCase()} option`}
                          className="text-blue-950 hover:bg-blue-50"
                          onClick={() => onEdit(option)}
                        >
                          <Pencil aria-hidden="true" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          disabled={isLastActiveOption}
                          aria-label={`Delete ${option.name}`}
                          title={isLastActiveOption ? "Keep at least one active option" : `Delete ${title.toLowerCase()} option`}
                          className="text-slate-500 hover:bg-red-50 hover:text-red-800"
                          onClick={() => onDelete(option.id)}
                        >
                          <Trash2 aria-hidden="true" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {options.length === 0 && (
                <tr>
                  <td colSpan={3} className="px-6 py-10 text-center text-sm text-slate-500">
                    No options yet. Use the plus button to add one.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </AccordionContent>
    </AccordionItem>
  );
}

function OverviewCard({
  title,
  activeCount,
  inactiveCount,
  icon,
}: {
  title: string;
  activeCount: number;
  inactiveCount: number;
  icon: ReactNode;
}) {
  return (
    <Card className="grid min-h-32 w-full grid-cols-[1fr_auto] grid-rows-[auto_1fr] items-center gap-x-4 gap-y-2 rounded-xl py-3 shadow-sm sm:w-[280px]">
      <CardHeader className="col-start-1 row-start-1 grid-cols-1 grid-rows-[auto] justify-items-start px-4 pb-0 text-left">
        <CardTitle className="text-sm font-bold text-blue-950">{title}</CardTitle>
      </CardHeader>
      <CardAction className="row-span-2 row-start-1 self-center justify-self-center pr-4 text-red-800">
        {icon}
      </CardAction>
      <CardContent className="col-start-1 row-start-2 space-y-2 px-4 text-left">
        <div className="flex items-baseline gap-2">
          <span className="font-heading text-2xl font-semibold leading-none tracking-tight tabular-nums text-blue-950">{activeCount}</span>
          <span className="text-xs font-bold text-emerald-700">Active</span>
        </div>
        <div className="flex items-baseline gap-1.5 text-xs text-slate-500">
          <span className="font-semibold tabular-nums text-slate-600">{inactiveCount}</span>
          <span className="font-semibold">Inactive</span>
        </div>
      </CardContent>
    </Card>
  );
}

export function EnrollmentSettingsForm({
  tuitionPlans: initialPlans,
  schedules: initialSchedules,
  proficiencyLevels: initialProficiencyLevels,
  learningReasons: initialLearningReasons,
}: {
  tuitionPlans: TuitionPlan[];
  schedules: Schedule[];
  proficiencyLevels: ChoiceOption[];
  learningReasons: ChoiceOption[];
}) {
  const router = useRouter();
  const [state, dispatch] = useReducer(enrollmentSettingsReducer, {
    tuitionPlans: initialPlans,
    schedules: initialSchedules,
    proficiencyLevels: initialProficiencyLevels,
    learningReasons: initialLearningReasons,
    saving: false,
    error: "",
    success: "",
    editingItem: null,
    editingError: "",
  });
  const {
    tuitionPlans,
    schedules,
    proficiencyLevels,
    learningReasons,
    saving,
    error,
    success,
    editingItem,
    editingError,
  } = state;
  const activeTuitionPlans = tuitionPlans.filter((plan) => plan.active).length;
  const activeSchedules = schedules.filter((schedule) => schedule.active).length;
  const activeProficiencyLevels = proficiencyLevels.filter((option) => option.active).length;
  const activeLearningReasons = learningReasons.filter((option) => option.active).length;

  const openNewPlan = () => {
    dispatch({ type: "open-editor", item: {
      type: "plan",
      isNew: true,
      value: { id: Date.now(), name: "", rate: 0, numberOfPayments: 1, active: true, sortOrder: tuitionPlans.length },
    } });
  };

  const openNewSchedule = () => {
    dispatch({ type: "open-editor", item: {
      type: "schedule",
      isNew: true,
      value: { id: Date.now(), name: "", days: 0, startTime: "", endTime: "", active: true, sortOrder: schedules.length },
    } });
  };

  const openNewOption = (category: ChoiceCategory) => {
    const options = category === "proficiency" ? proficiencyLevels : learningReasons;
    dispatch({ type: "open-editor", item: {
      type: category,
      isNew: true,
      value: { id: Date.now(), name: "", active: true, sortOrder: options.length },
    } });
  };

  const saveEditingItem = () => {
    if (!editingItem) return;
    dispatch({ type: "editor-error", error: "" });

    if (!editingItem.value.name.trim()) {
      dispatch({ type: "editor-error", error: "Enter a name before saving." });
      return;
    }

    if (editingItem.type === "plan") {
      if (!Number.isInteger(editingItem.value.rate) || editingItem.value.rate < 1) {
        dispatch({ type: "editor-error", error: "Enter a valid rate greater than zero." });
        return;
      }
      if (!Number.isInteger(editingItem.value.numberOfPayments) || editingItem.value.numberOfPayments < 1 || editingItem.value.numberOfPayments > 12) {
        dispatch({ type: "editor-error", error: "Enter a payment count between 1 and 12." });
        return;
      }

      dispatch({ type: "save-plan", item: editingItem.value, isNew: editingItem.isNew });
      return;
    }

    if (editingItem.type === "schedule") {
      const { days, startTime, endTime } = editingItem.value;
      if (days === 0) {
        dispatch({ type: "editor-error", error: "Select at least one class day." });
        return;
      }
      if (!startTime || !endTime) {
        dispatch({ type: "editor-error", error: "Choose a start time and end time." });
        return;
      }
      if (endTime <= startTime) {
        dispatch({ type: "editor-error", error: "End time must be after start time." });
        return;
      }
      dispatch({ type: "save-schedule", item: editingItem.value, isNew: editingItem.isNew });
      return;
    }

    const options = editingItem.type === "proficiency" ? proficiencyLevels : learningReasons;
    const name = editingItem.value.name.trim().toLocaleLowerCase();
    if (options.some((option) => option.id !== editingItem.value.id && option.name.trim().toLocaleLowerCase() === name)) {
      dispatch({ type: "editor-error", error: "An option with this name already exists." });
      return;
    }

    dispatch({
      type: "save-option",
      category: editingItem.type,
      item: { ...editingItem.value, name: editingItem.value.name.trim() },
      isNew: editingItem.isNew,
    });
  };

  const save = async (event: FormEvent) => {
    event.preventDefault();
    if (!activeProficiencyLevels || !activeLearningReasons) {
      dispatch({ type: "request-fail", error: "Keep at least one Spanish level and one learning reason active." });
      return;
    }
    dispatch({ type: "request-start" });

    try {
      const response = await fetch("/api/admin/settings/enrollment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tuitionPlans,
          schedules,
          proficiencyLevels,
          learningReasons,
        }),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) {
        dispatch({ type: "request-fail", error: result.error ?? "Unable to save enrollment settings." });
        return;
      }
      dispatch({ type: "request-success" });
      router.refresh();
    } catch {
      dispatch({ type: "request-fail", error: "Unable to save enrollment settings." });
    }
  };

  return (
    <>
    <form onSubmit={save} className="mt-8 w-full max-w-none space-y-8 font-body">
      <section className="space-y-3">
        <h3 className="font-heading text-sm font-semibold text-blue-950">Overview</h3>
        <div className="grid w-full grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <OverviewCard
            title="Tuition plans"
            activeCount={activeTuitionPlans}
            inactiveCount={tuitionPlans.length - activeTuitionPlans}
            icon={<BadgeDollarSign className="opacity-[0.35]" size={64} aria-hidden="true" />}
          />
          <OverviewCard
            title="Class schedules"
            activeCount={activeSchedules}
            inactiveCount={schedules.length - activeSchedules}
            icon={<CalendarDays className="opacity-[0.35]" size={64} aria-hidden="true" />}
          />
          <OverviewCard
            title="Spanish levels"
            activeCount={activeProficiencyLevels}
            inactiveCount={proficiencyLevels.length - activeProficiencyLevels}
            icon={<GraduationCap className="opacity-[0.35]" size={64} aria-hidden="true" />}
          />
          <OverviewCard
            title="Learning reasons"
            activeCount={activeLearningReasons}
            inactiveCount={learningReasons.length - activeLearningReasons}
            icon={<Target className="opacity-[0.35]" size={64} aria-hidden="true" />}
          />
        </div>
      </section>

      <div className="w-full space-y-5">
      <Accordion defaultValue={["tuition"]} className="w-full space-y-5">
      <AccordionItem value="tuition" className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center gap-4 bg-white px-5 py-3 sm:px-6 sm:py-4">
          <AccordionTrigger className="min-w-0 px-0 py-2 hover:font-medium [&>svg[data-slot=accordion-trigger-icon]]:hidden">
          <span className="flex min-w-0 items-center gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-red-50 text-red-800">
              <BadgeDollarSign size={19} aria-hidden="true" />
            </span>
            <span className="min-w-0">
              <span className="block font-heading text-base font-bold leading-6 text-blue-950">Tuition plans</span>
              <span className="mt-0.5 block text-sm leading-5 text-slate-500">Set plan names, rates, and payment counts.</span>
            </span>
          </span>
          </AccordionTrigger>
          <Button
            type="button"
            size="icon"
            aria-label="Add tuition plan"
            title="Add tuition plan"
            className="size-10 shrink-0 rounded-full bg-red-800 text-white shadow-md ring-4 ring-red-50 transition hover:scale-105 hover:bg-red-900"
            onClick={openNewPlan}
          >
            <Plus aria-hidden="true" />
          </Button>
        </div>
        <AccordionContent className="border-t border-slate-200">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[620px] border-collapse text-left text-sm">
              <caption className="sr-only">Tuition plans</caption>
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th scope="col" className="px-5 py-3 sm:px-6">Plan</th>
                  <th scope="col" className="px-4 py-3">Rate</th>
                  <th scope="col" className="px-4 py-3">Payments</th>
                  <th scope="col" className="px-5 py-3 text-right sm:px-6">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {tuitionPlans.map((plan) => (
                  <tr key={plan.id} className="transition-colors hover:bg-slate-50/70">
                    <th scope="row" className="px-5 py-4 font-semibold text-blue-950 sm:px-6">{plan.name}</th>
                    <td className="whitespace-nowrap px-4 py-4 text-slate-700">PHP {plan.rate.toLocaleString("en-PH")}</td>
                    <td className="whitespace-nowrap px-4 py-4 text-slate-700">
                      {plan.numberOfPayments} {plan.numberOfPayments === 1 ? "payment" : "payments"}
                    </td>
                    <td className="px-5 py-3 sm:px-6">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`${plan.active ? "Deactivate" : "Activate"} ${plan.name}`}
                          aria-pressed={plan.active}
                          title={plan.active ? "Active — click to deactivate" : "Inactive — click to activate"}
                          className={plan.active ? "text-emerald-700 hover:bg-emerald-50" : "text-slate-400 hover:bg-slate-100"}
                          onClick={() => dispatch({ type: "toggle-plan", id: plan.id })}
                        >
                          {plan.active ? <CircleCheck aria-hidden="true" /> : <Circle aria-hidden="true" />}
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Edit ${plan.name}`}
                          title="Edit tuition plan"
                          className="text-blue-950 hover:bg-blue-50"
                          onClick={() => dispatch({ type: "open-editor", item: { type: "plan", isNew: false, value: { ...plan } } })}
                        >
                          <Pencil aria-hidden="true" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Delete ${plan.name}`}
                          title="Delete tuition plan"
                          className="text-slate-500 hover:bg-red-50 hover:text-red-800"
                          onClick={() => dispatch({ type: "delete-plan", id: plan.id })}
                        >
                          <Trash2 aria-hidden="true" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
                {tuitionPlans.length === 0 && (
                  <tr>
                    <td colSpan={4} className="px-6 py-10 text-center text-sm text-slate-500">No tuition plans yet. Use the plus button to add one.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </AccordionContent>
      </AccordionItem>

      <AccordionItem value="schedules" className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center gap-4 bg-white px-5 py-3 sm:px-6 sm:py-4">
          <AccordionTrigger className="min-w-0 px-0 py-2 hover:font-medium [&>svg[data-slot=accordion-trigger-icon]]:hidden">
          <span className="flex min-w-0 items-center gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-red-50 text-red-800">
              <CalendarDays size={19} aria-hidden="true" />
            </span>
            <span className="min-w-0">
              <span className="block font-heading text-base font-bold leading-6 text-blue-950">Class schedules</span>
              <span className="mt-0.5 block text-sm leading-5 text-slate-500">Set recurring class days and the time range.</span>
            </span>
          </span>
          </AccordionTrigger>
          <Button
            type="button"
            size="icon"
            aria-label="Add class schedule"
            title="Add class schedule"
            className="size-10 shrink-0 rounded-full bg-red-800 text-white shadow-md ring-4 ring-red-50 transition hover:scale-105 hover:bg-red-900"
            onClick={openNewSchedule}
          >
            <Plus aria-hidden="true" />
          </Button>
        </div>
        <AccordionContent className="border-t border-slate-200">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-left text-sm">
              <caption className="sr-only">Class schedules</caption>
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th scope="col" className="px-5 py-3 sm:px-6">Schedule</th>
                  <th scope="col" className="px-4 py-3">Class days and time</th>
                  <th scope="col" className="px-5 py-3 text-right sm:px-6">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {schedules.map((schedule) => (
                  <tr key={schedule.id} className="transition-colors hover:bg-slate-50/70">
                    <th scope="row" className="px-5 py-4 font-semibold text-blue-950 sm:px-6">{schedule.name}</th>
                    <td className="max-w-0 px-4 py-4">
                      {schedule.days > 0 && schedule.startTime && schedule.endTime
                        ? <span className="rounded-md bg-slate-100 px-2 py-1 text-xs text-slate-700">{formatEnrollmentWeekdays(schedule.days)} · {formatEnrollmentTimeRange(schedule.startTime, schedule.endTime)}</span>
                        : <span className="text-xs text-slate-500">Set class days and time</span>}
                    </td>
                    <td className="px-5 py-3 sm:px-6">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          disabled={schedule.days === 0 || !schedule.startTime || !schedule.endTime}
                          aria-label={`${schedule.active ? "Deactivate" : "Activate"} ${schedule.name}`}
                          aria-pressed={schedule.active}
                          title={schedule.active ? "Active — click to deactivate" : "Inactive — click to activate"}
                          className={schedule.active ? "text-emerald-700 hover:bg-emerald-50" : "text-slate-400 hover:bg-slate-100"}
                          onClick={() => dispatch({ type: "toggle-schedule", id: schedule.id })}
                        >
                          {schedule.active ? <CircleCheck aria-hidden="true" /> : <Circle aria-hidden="true" />}
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Edit ${schedule.name}`}
                          title="Edit class schedule"
                          className="text-blue-950 hover:bg-blue-50"
                          onClick={() => dispatch({ type: "open-editor", item: { type: "schedule", isNew: false, value: { ...schedule } } })}
                        >
                          <Pencil aria-hidden="true" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Delete ${schedule.name}`}
                          title="Delete schedule"
                          className="text-slate-500 hover:bg-red-50 hover:text-red-800"
                          onClick={() => dispatch({ type: "delete-schedule", id: schedule.id })}
                        >
                          <Trash2 aria-hidden="true" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
                {schedules.length === 0 && (
                  <tr>
                    <td colSpan={3} className="px-6 py-10 text-center text-sm text-slate-500">No schedules yet. Use the plus button to add one.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </AccordionContent>
      </AccordionItem>
        <OptionSettingsSection
          value="proficiency"
          title="Spanish levels"
          description="Manage the options shown for a learner's current level."
          icon={<GraduationCap size={19} aria-hidden="true" />}
          options={proficiencyLevels}
          onAdd={() => openNewOption("proficiency")}
          onEdit={(option) => dispatch({
            type: "open-editor",
            item: { type: "proficiency", isNew: false, value: { ...option } },
          })}
          onToggle={(id) => dispatch({ type: "toggle-option", category: "proficiency", id })}
          onDelete={(id) => dispatch({ type: "delete-option", category: "proficiency", id })}
        />
        <OptionSettingsSection
          value="learning-reasons"
          title="Learning reasons"
          description="Manage the options shown for why learners study Spanish."
          icon={<Target size={19} aria-hidden="true" />}
          options={learningReasons}
          onAdd={() => openNewOption("learningReason")}
          onEdit={(option) => dispatch({
            type: "open-editor",
            item: { type: "learningReason", isNew: false, value: { ...option } },
          })}
          onToggle={(id) => dispatch({ type: "toggle-option", category: "learningReason", id })}
          onDelete={(id) => dispatch({ type: "delete-option", category: "learningReason", id })}
        />
      </Accordion>

      <div className="flex flex-col gap-5 rounded-xl border border-blue-950/10 bg-blue-950/[0.03] p-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div aria-live="polite">
          {error ? (
            <p role="alert" className="text-sm font-medium text-red-800">{error}</p>
          ) : success ? (
            <p role="status" className="flex items-center gap-2 text-sm font-medium text-green-700">
              <Check className="text-red-800" size={16} aria-hidden="true" />
              {success}
            </p>
          ) : (
            <p className="text-xs text-slate-600">Save to apply your changes.</p>
          )}
        </div>
        <Button
          type="submit"
          disabled={
            saving
            || tuitionPlans.length === 0
            || schedules.length === 0
            || activeProficiencyLevels === 0
            || activeLearningReasons === 0
          }
          className="h-10 bg-red-800 px-5 text-white hover:bg-red-900"
        >
          {saving ? "Saving settings..." : "Save enrollment settings"}
        </Button>
      </div>
      </div>
    </form>
    <Dialog
      open={editingItem !== null}
      onOpenChange={(open) => {
        if (!open) {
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
          <Button type="button" variant="outline" className="border-red-800 text-red-800 hover:bg-red-50 hover:text-red-900" onClick={() => dispatch({ type: "close-editor" })}>Cancel</Button>
          <Button type="button" className="bg-red-800 text-white hover:bg-red-900" onClick={saveEditingItem}>
            {editingItem?.isNew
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
    </>
  );
}
