"use client";

import { useRouter } from "next/navigation";
import { useReducer, useRef, type ReactNode } from "react";
import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors } from "@dnd-kit/core";
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { BadgeDollarSign, CalendarDays, Circle, CircleCheck, GraduationCap, GripVertical, LoaderCircle, Pencil, Plus, Target, Trash2 } from "lucide-react";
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
import { enrollmentWeekdays, formatEnrollmentTimeRange, formatEnrollmentWeekdays } from "@/lib/settings/enrollment-days";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";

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
type SettingsSection = "tuition" | "schedules" | "proficiency" | "learningReasons";

type EditingItem =
  | { type: "plan"; isNew: boolean; value: TuitionPlan }
  | { type: "schedule"; isNew: boolean; value: Schedule }
  | { type: ChoiceCategory; isNew: boolean; value: ChoiceOption };

type EnrollmentSettingsData = {
  tuitionPlans: TuitionPlan[];
  schedules: Schedule[];
  proficiencyLevels: ChoiceOption[];
  learningReasons: ChoiceOption[];
};

const timeOptions = Array.from({ length: 48 }, (_, index) => {
  const hours = String(Math.floor(index / 2)).padStart(2, "0");
  const minutes = index % 2 === 0 ? "00" : "30";
  return `${hours}:${minutes}`;
});
const timeOptionItems = timeOptions.map((time) => ({ value: time, label: time }));

const settingsSections: Record<SettingsSection, { title: string; description: string; icon: ReactNode }> = {
  tuition: {
    title: "Tuition plans",
    description: "Set plan names, rates, and payment counts.",
    icon: <BadgeDollarSign size={19} aria-hidden="true" />,
  },
  schedules: {
    title: "Class schedules",
    description: "Set recurring class days and the time range.",
    icon: <CalendarDays size={19} aria-hidden="true" />,
  },
  proficiency: {
    title: "Spanish levels",
    description: "Manage the options shown for a learner's current level.",
    icon: <GraduationCap size={19} aria-hidden="true" />,
  },
  learningReasons: {
    title: "Learning reasons",
    description: "Manage the options shown for why learners study Spanish.",
    icon: <Target size={19} aria-hidden="true" />,
  },
};

const settingsSectionOrder: SettingsSection[] = ["tuition", "schedules", "proficiency", "learningReasons"];

function EnrollmentStatusBadge({ active }: { active: boolean }) {
  return (
    <span className={`inline-flex w-fit rounded-full px-2 py-0.5 text-[10px] font-semibold ${
      active ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"
    }`}>
      {active ? "Active" : "Inactive"}
    </span>
  );
}

function reorderById<T extends { id: number; sortOrder: number }>(
  items: T[],
  sourceId: number,
  targetId: number,
) {
  const sourceIndex = items.findIndex((item) => item.id === sourceId);
  const targetIndex = items.findIndex((item) => item.id === targetId);
  if (sourceIndex < 0 || targetIndex < 0 || sourceIndex === targetIndex) return items;

  const reordered = [...items];
  const [movedItem] = reordered.splice(sourceIndex, 1);
  reordered.splice(targetIndex, 0, movedItem);
  return reordered.map((item, index) => ({ ...item, sortOrder: index }));
}

function SortableSettingsList({
  items,
  onReorder,
  children,
}: {
  items: { id: number }[];
  onReorder: (sourceId: number, targetId: number) => void;
  children: ReactNode;
}) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={({ active, over }) => {
        if (over && active.id !== over.id) {
          onReorder(Number(active.id), Number(over.id));
        }
      }}
    >
      <SortableContext
        items={items.map((item) => item.id)}
        strategy={verticalListSortingStrategy}
      >
        {children}
      </SortableContext>
    </DndContext>
  );
}

function SortableSettingsItem({
  section,
  itemId,
  itemName,
  saving,
  savingAction,
  children,
}: {
  section: SettingsSection;
  itemId: number;
  itemName: string;
  saving: boolean;
  savingAction: string | null;
  children: ReactNode;
}) {
  const {
    attributes,
    isDragging,
    listeners,
    setActivatorNodeRef,
    setNodeRef,
    transform,
    transition,
  } = useSortable({ id: itemId, disabled: saving });
  const actionKey = `reorder-${section}-${itemId}`;

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`flex min-w-0 items-center gap-2 px-3 py-2 transition-colors ${
        isDragging ? "relative z-10 bg-white shadow-md" : "hover:bg-slate-50/70"
      }`}
    >
      <button
        ref={setActivatorNodeRef}
        type="button"
        disabled={saving}
        aria-label={`Reorder ${itemName}`}
        title="Drag to reorder"
        className="flex size-8 shrink-0 cursor-grab items-center justify-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-blue-950 active:cursor-grabbing disabled:cursor-not-allowed"
        {...attributes}
        {...listeners}
      >
        {savingAction === actionKey
          ? <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
          : <GripVertical className="size-4" aria-hidden="true" />}
      </button>
      {children}
    </li>
  );
}

type EnrollmentSettingsState = EnrollmentSettingsData & {
  selectedSection: SettingsSection;
  saving: boolean;
  savingAction: string | null;
  editingItem: EditingItem | null;
  editingError: string;
};

type EnrollmentSettingsAction =
  | { type: "select-section"; section: SettingsSection }
  | { type: "open-editor"; item: EditingItem }
  | { type: "close-editor" }
  | { type: "editor-error"; error: string }
  | { type: "update-plan-editor"; patch: Partial<Pick<TuitionPlan, "name" | "rate" | "numberOfPayments">> }
  | { type: "update-schedule-editor"; patch: Partial<Pick<Schedule, "name" | "days" | "startTime" | "endTime">> }
  | { type: "update-option-editor"; patch: Partial<Pick<ChoiceOption, "name">> }
  | { type: "sort-settings"; settings: EnrollmentSettingsData }
  | { type: "request-start"; actionKey: string }
  | { type: "request-fail" }
  | { type: "request-success"; settings: EnrollmentSettingsData };

function enrollmentSettingsReducer(
  state: EnrollmentSettingsState,
  action: EnrollmentSettingsAction,
): EnrollmentSettingsState {
  switch (action.type) {
    case "select-section":
      return { ...state, selectedSection: action.section };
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
    case "sort-settings":
      return { ...state, ...action.settings };
    case "request-start":
      return { ...state, saving: true, savingAction: action.actionKey };
    case "request-fail":
      return { ...state, saving: false, savingAction: null };
    case "request-success":
      return {
        ...state,
        ...action.settings,
        saving: false,
        savingAction: null,
        editingItem: null,
        editingError: "",
      };
    default:
      return state;
  }
}

function OptionSettingsList({
  category,
  options,
  saving,
  savingAction,
  onEdit,
  onToggle,
  onDelete,
  onReorder,
}: {
  category: ChoiceCategory;
  options: ChoiceOption[];
  saving: boolean;
  savingAction: string | null;
  onEdit: (option: ChoiceOption) => void;
  onToggle: (id: number) => void;
  onDelete: (id: number) => void;
  onReorder: (sourceId: number, targetId: number) => void;
}) {
  const activeCount = options.filter((option) => option.active).length;
  const section = category === "proficiency" ? "proficiency" : "learningReasons";

  return (
    <SortableSettingsList items={options} onReorder={onReorder}>
      <ul className="divide-y divide-slate-100">
        {options.map((option) => {
          const isLastActiveOption = option.active && activeCount === 1;
          const toggleActionKey = `option-${category}-toggle-${option.id}`;
          const deleteActionKey = `option-${category}-delete-${option.id}`;
          return (
            <SortableSettingsItem
              key={option.id}
              section={section}
              itemId={option.id}
              itemName={option.name}
              saving={saving}
              savingAction={savingAction}
            >
              <div className="min-w-0 flex-1">
                <p className="break-words font-semibold text-blue-950">{option.name}</p>
                <div className="mt-1"><EnrollmentStatusBadge active={option.active} /></div>
              </div>
              <div className="flex shrink-0 items-center gap-0">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  disabled={saving || isLastActiveOption}
                  aria-label={`${option.active ? "Deactivate" : "Activate"} ${option.name}`}
                  aria-pressed={option.active}
                  title={isLastActiveOption ? "Keep at least one active option" : option.active ? "Active — click to deactivate" : "Inactive — click to activate"}
                  className={option.active ? "text-emerald-700 hover:bg-emerald-50" : "text-slate-400 hover:bg-slate-100"}
                  onClick={() => onToggle(option.id)}
                >
                  {savingAction === toggleActionKey
                    ? <LoaderCircle className="animate-spin" aria-hidden="true" />
                    : option.active ? <CircleCheck aria-hidden="true" /> : <Circle aria-hidden="true" />}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  disabled={saving}
                  aria-label={`Edit ${option.name}`}
                  className="text-blue-950 hover:bg-blue-50"
                  onClick={() => onEdit(option)}
                >
                  <Pencil aria-hidden="true" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  disabled={saving || isLastActiveOption}
                  aria-label={`Delete ${option.name}`}
                  title={isLastActiveOption ? "Keep at least one active option" : "Delete option"}
                  className="text-slate-500 hover:bg-red-50 hover:text-red-800"
                  onClick={() => onDelete(option.id)}
                >
                  {savingAction === deleteActionKey
                    ? <LoaderCircle className="animate-spin" aria-hidden="true" />
                    : <Trash2 aria-hidden="true" />}
                </Button>
              </div>
            </SortableSettingsItem>
          );
        })}
        {options.length === 0 && (
          <li className="px-5 py-6 text-center text-sm text-slate-500">
            No options yet. Use the add button to create one.
          </li>
        )}
      </ul>
    </SortableSettingsList>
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
    selectedSection: "tuition",
    saving: false,
    savingAction: null,
    editingItem: null,
    editingError: "",
  });
  const {
    tuitionPlans,
    schedules,
    proficiencyLevels,
    learningReasons,
    selectedSection,
    saving,
    savingAction,
    editingItem,
    editingError,
  } = state;
  const currentSettings: EnrollmentSettingsData = {
    tuitionPlans,
    schedules,
    proficiencyLevels,
    learningReasons,
  };
  const savingRef = useRef(false);
  const sortSaveQueueRef = useRef<Promise<void>>(Promise.resolve());
  const sortVersionRef = useRef(0);
  const selectedSectionInfo = settingsSections[selectedSection];
  const selectedItemCount = selectedSection === "tuition"
    ? tuitionPlans.length
    : selectedSection === "schedules"
      ? schedules.length
      : selectedSection === "proficiency"
        ? proficiencyLevels.length
        : learningReasons.length;
  const selectedItemLimit = selectedSection === "tuition" || selectedSection === "proficiency"
    ? 20
    : selectedSection === "schedules"
      ? 50
      : 30;
  const selectedAddLabel = selectedSection === "tuition"
    ? "Add plan"
    : selectedSection === "schedules"
      ? "Add schedule"
      : selectedSection === "proficiency"
        ? "Add level"
        : "Add reason";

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

  const addSelectedSetting = () => {
    if (selectedSection === "tuition") {
      openNewPlan();
    } else if (selectedSection === "schedules") {
      openNewSchedule();
    } else {
      openNewOption(selectedSection === "proficiency" ? "proficiency" : "learningReason");
    }
  };

  const persistSettings = async (settings: EnrollmentSettingsData, actionKey: string) => {
    if (savingRef.current) return false;

    if (!settings.tuitionPlans.length || !settings.schedules.length) {
      toast.error("At least one tuition plan and one class schedule must remain.");
      return false;
    }
    if (
      settings.tuitionPlans.length > 20
      || settings.schedules.length > 50
      || settings.proficiencyLevels.length > 20
      || settings.learningReasons.length > 30
    ) {
      toast.error("This category has reached its maximum number of items.");
      return false;
    }
    if (
      !settings.proficiencyLevels.some((option) => option.active)
      || !settings.learningReasons.some((option) => option.active)
    ) {
      toast.error("At least one Spanish level and one learning reason must remain active.");
      return false;
    }

    savingRef.current = true;
    dispatch({ type: "request-start", actionKey });

    try {
      await sortSaveQueueRef.current;
      const response = await fetch("/api/admin/settings/enrollment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) {
        dispatch({ type: "request-fail" });
        toast.error(result.error ?? "Unable to save enrollment settings. Please try again.", { id: "enrollment-settings-save" });
        return false;
      }

      dispatch({ type: "request-success", settings });
      toast.success("Enrollment settings saved successfully.", { id: "enrollment-settings-save" });
      router.refresh();
      return true;
    } catch {
      dispatch({ type: "request-fail" });
      toast.error("Unable to save enrollment settings. Please try again.", { id: "enrollment-settings-save" });
      return false;
    } finally {
      savingRef.current = false;
    }
  };

  const persistSort = (settings: EnrollmentSettingsData, previousSettings: EnrollmentSettingsData) => {
    if (savingRef.current) return;

    const version = ++sortVersionRef.current;
    dispatch({ type: "sort-settings", settings });

    const request = sortSaveQueueRef.current.then(async () => {
      const response = await fetch("/api/admin/settings/enrollment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) {
        throw new Error(result.error ?? "Unable to save the new item order.");
      }
    });

    sortSaveQueueRef.current = request.catch(() => undefined);
    void request.catch((error: unknown) => {
      if (sortVersionRef.current === version) {
        dispatch({ type: "sort-settings", settings: previousSettings });
      }
      toast.error(
        error instanceof Error ? error.message : "Unable to save the new item order. Please try again.",
        { id: "enrollment-settings-sort" },
      );
    });
  };

  const reorderSettings = (section: SettingsSection, sourceId: number, targetId: number) => {
    if (savingRef.current) return;

    if (section === "tuition") {
      const reordered = reorderById(tuitionPlans, sourceId, targetId);
      if (reordered !== tuitionPlans) {
        persistSort(
          { ...currentSettings, tuitionPlans: reordered },
          currentSettings,
        );
      }
      return;
    }

    if (section === "schedules") {
      const reordered = reorderById(schedules, sourceId, targetId);
      if (reordered !== schedules) {
        persistSort(
          { ...currentSettings, schedules: reordered },
          currentSettings,
        );
      }
      return;
    }

    const options = section === "proficiency" ? proficiencyLevels : learningReasons;
    const reordered = reorderById(options, sourceId, targetId);
    if (reordered === options) return;

    persistSort(section === "proficiency"
      ? { ...currentSettings, proficiencyLevels: reordered }
      : { ...currentSettings, learningReasons: reordered }, currentSettings);
  };

  const togglePlan = (id: number) => {
    void persistSettings({
      ...currentSettings,
      tuitionPlans: tuitionPlans.map((plan) =>
        plan.id === id ? { ...plan, active: !plan.active } : plan),
    }, `plan-toggle-${id}`);
  };

  const deletePlan = (id: number) => {
    void persistSettings({
      ...currentSettings,
      tuitionPlans: tuitionPlans.filter((plan) => plan.id !== id),
    }, `plan-delete-${id}`);
  };

  const toggleSchedule = (id: number) => {
    void persistSettings({
      ...currentSettings,
      schedules: schedules.map((schedule) =>
        schedule.id === id ? { ...schedule, active: !schedule.active } : schedule),
    }, `schedule-toggle-${id}`);
  };

  const deleteSchedule = (id: number) => {
    void persistSettings({
      ...currentSettings,
      schedules: schedules.filter((schedule) => schedule.id !== id),
    }, `schedule-delete-${id}`);
  };

  const toggleOption = (category: ChoiceCategory, id: number) => {
    const options = category === "proficiency" ? proficiencyLevels : learningReasons;
    const selectedOption = options.find((option) => option.id === id);
    if (selectedOption?.active && options.filter((option) => option.active).length === 1) return;

    const updatedOptions = options.map((option) =>
      option.id === id ? { ...option, active: !option.active } : option);
    void persistSettings(category === "proficiency"
      ? { ...currentSettings, proficiencyLevels: updatedOptions }
      : { ...currentSettings, learningReasons: updatedOptions }, `option-${category}-toggle-${id}`);
  };

  const deleteOption = (category: ChoiceCategory, id: number) => {
    const updatedOptions = (category === "proficiency" ? proficiencyLevels : learningReasons)
      .filter((option) => option.id !== id);
    void persistSettings(category === "proficiency"
      ? { ...currentSettings, proficiencyLevels: updatedOptions }
      : { ...currentSettings, learningReasons: updatedOptions }, `option-${category}-delete-${id}`);
  };

  const saveEditingItem = async () => {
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

      const item = { ...editingItem.value, name: editingItem.value.name.trim() };
      await persistSettings({
        ...currentSettings,
        tuitionPlans: editingItem.isNew
          ? [...tuitionPlans, item]
          : tuitionPlans.map((plan) => plan.id === item.id ? item : plan),
      }, "editor-save");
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
      const item = { ...editingItem.value, name: editingItem.value.name.trim() };
      await persistSettings({
        ...currentSettings,
        schedules: editingItem.isNew
          ? [...schedules, item]
          : schedules.map((schedule) => schedule.id === item.id ? item : schedule),
      }, "editor-save");
      return;
    }

    const options = editingItem.type === "proficiency" ? proficiencyLevels : learningReasons;
    const name = editingItem.value.name.trim().toLocaleLowerCase();
    if (options.some((option) => option.id !== editingItem.value.id && option.name.trim().toLocaleLowerCase() === name)) {
      dispatch({ type: "editor-error", error: "An option with this name already exists." });
      return;
    }

    const item = { ...editingItem.value, name: editingItem.value.name.trim() };
    const updatedOptions = editingItem.isNew
      ? [...options, item]
      : options.map((option) => option.id === item.id ? item : option);
    await persistSettings(editingItem.type === "proficiency"
      ? { ...currentSettings, proficiencyLevels: updatedOptions }
      : { ...currentSettings, learningReasons: updatedOptions }, "editor-save");
  };

  return (
    <>
    <div className="mt-6 w-full space-y-5 font-body">
      <fieldset
        disabled={saving}
        aria-busy={saving}
        className="m-0 min-w-0 border-0 p-0 [&_button:disabled]:opacity-100"
      >
      <div className="grid gap-5 lg:grid-cols-3">
        <nav aria-label="Enrollment settings categories" className="space-y-2 lg:col-span-1">
          {settingsSectionOrder.map((section) => {
            const info = settingsSections[section];
            const isSelected = selectedSection === section;

            return (
              <button
                key={section}
                type="button"
                aria-pressed={isSelected}
                aria-controls="enrollment-settings-panel"
                className={`flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left transition-colors ${
                  isSelected
                    ? "border-red-200 bg-red-50 text-red-900 shadow-sm"
                    : "border-slate-200 bg-white text-slate-700 hover:border-red-200 hover:bg-slate-50"
                }`}
                onClick={() => dispatch({ type: "select-section", section })}
              >
                <span className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${
                  isSelected ? "bg-white text-red-800" : "bg-slate-50 text-slate-500"
                }`}>
                  {info.icon}
                </span>
                <span className="font-heading text-sm font-semibold">{info.title}</span>
              </button>
            );
          })}
        </nav>

        <section
          id="enrollment-settings-panel"
          aria-labelledby="enrollment-settings-panel-heading"
          className="min-w-0 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm lg:col-span-2"
        >
          <header className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-red-50 text-red-800">
                {selectedSectionInfo.icon}
              </span>
              <div className="min-w-0">
                <h2 id="enrollment-settings-panel-heading" className="font-heading text-sm font-bold leading-5 text-blue-950">
                  {selectedSectionInfo.title}
                </h2>
                <p className="mt-0.5 text-xs leading-4 text-slate-500">{selectedSectionInfo.description}</p>
              </div>
            </div>
            <Button
              type="button"
              disabled={saving || selectedItemCount >= selectedItemLimit}
              title={selectedItemCount >= selectedItemLimit
                ? `Maximum of ${selectedItemLimit} items`
                : selectedAddLabel}
              className="h-9 shrink-0 gap-2 rounded-lg bg-red-800 px-3 text-white shadow-sm hover:bg-red-900"
              onClick={addSelectedSetting}
            >
              <Plus size={16} aria-hidden="true" />
              {selectedAddLabel}
            </Button>
          </header>

          <div className="max-h-[65vh] overflow-x-hidden overflow-y-auto overscroll-contain border-t border-slate-200">
            {selectedSection === "tuition" && (
              <SortableSettingsList
                items={tuitionPlans}
                onReorder={(sourceId, targetId) => reorderSettings("tuition", sourceId, targetId)}
              >
                <ul className="divide-y divide-slate-100">
                  {tuitionPlans.map((plan) => (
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
                          onClick={() => togglePlan(plan.id)}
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
                          onClick={() => dispatch({ type: "open-editor", item: { type: "plan", isNew: false, value: { ...plan } } })}
                        >
                          <Pencil aria-hidden="true" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          disabled={saving || tuitionPlans.length === 1}
                          aria-label={`Delete ${plan.name}`}
                          title={tuitionPlans.length === 1 ? "Keep at least one tuition plan" : "Delete tuition plan"}
                          className="text-slate-500 hover:bg-red-50 hover:text-red-800"
                          onClick={() => deletePlan(plan.id)}
                        >
                          {savingAction === `plan-delete-${plan.id}`
                            ? <LoaderCircle className="animate-spin" aria-hidden="true" />
                            : <Trash2 aria-hidden="true" />}
                        </Button>
                      </div>
                    </SortableSettingsItem>
                  ))}
                  {tuitionPlans.length === 0 && (
                    <li className="px-5 py-6 text-center text-sm text-slate-500">No tuition plans yet. Use the add button to create one.</li>
                  )}
                </ul>
              </SortableSettingsList>
            )}

            {selectedSection === "schedules" && (
              <SortableSettingsList
                items={schedules}
                onReorder={(sourceId, targetId) => reorderSettings("schedules", sourceId, targetId)}
              >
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
                          onClick={() => toggleSchedule(schedule.id)}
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
                          onClick={() => dispatch({ type: "open-editor", item: { type: "schedule", isNew: false, value: { ...schedule } } })}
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
                          onClick={() => deleteSchedule(schedule.id)}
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
            )}

            {selectedSection === "proficiency" && (
              <OptionSettingsList
                category="proficiency"
                options={proficiencyLevels}
                saving={saving}
                savingAction={savingAction}
                onEdit={(option) => dispatch({ type: "open-editor", item: { type: "proficiency", isNew: false, value: { ...option } } })}
                onToggle={(id) => toggleOption("proficiency", id)}
                onDelete={(id) => deleteOption("proficiency", id)}
                onReorder={(sourceId, targetId) => reorderSettings("proficiency", sourceId, targetId)}
              />
            )}

            {selectedSection === "learningReasons" && (
              <OptionSettingsList
                category="learningReason"
                options={learningReasons}
                saving={saving}
                savingAction={savingAction}
                onEdit={(option) => dispatch({ type: "open-editor", item: { type: "learningReason", isNew: false, value: { ...option } } })}
                onToggle={(id) => toggleOption("learningReason", id)}
                onDelete={(id) => deleteOption("learningReason", id)}
                onReorder={(sourceId, targetId) => reorderSettings("learningReasons", sourceId, targetId)}
              />
            )}
          </div>
        </section>
      </div>
      </fieldset>
    </div>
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
          <Button type="button" disabled={saving} className="bg-red-800 text-white hover:bg-red-900 disabled:opacity-100" onClick={saveEditingItem}>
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
    </>
  );
}
