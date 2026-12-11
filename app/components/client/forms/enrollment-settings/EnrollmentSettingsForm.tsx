"use client";

import { useRouter } from "next/navigation";
import { useReducer, useRef, useState, type ReactNode } from "react";
import { BadgeDollarSign, CalendarDays, GraduationCap, LoaderCircle, Plus, Target, UsersRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import {
  EnrollmentSettingsDeleteDialog,
  type EnrollmentSettingsDeleteTarget,
} from "./EnrollmentSettingsDeleteDialog";
import { EnrollmentSettingsEditorDialog } from "./EnrollmentSettingsEditorDialog";
import { OptionSettingsList } from "./EnrollmentSettingsLists";
import {
  EnrollmentBatchesSettingsSection,
  SchedulesSettingsSection,
  TuitionPlansSettingsSection,
} from "./EnrollmentSettingsSections";
import type {
  ChoiceCategory,
  ChoiceOption,
  EditingItem,
  EnrollmentBatch,
  EnrollmentSettingsAction,
  EnrollmentSettingsData,
  Schedule,
  SettingsSection,
  TuitionPlan,
} from "./types";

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
  batch: {
    title: "Enrollment batches",
    description: "Add batches and choose which one is active for new requests.",
    icon: <UsersRound size={19} aria-hidden="true" />,
  },
};

const settingsSectionOrder: SettingsSection[] = ["tuition", "schedules", "proficiency", "learningReasons", "batch"];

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

type EnrollmentSettingsState = EnrollmentSettingsData & {
  selectedSection: SettingsSection;
  saving: boolean;
  savingAction: string | null;
  editingItem: EditingItem | null;
  editingError: string;
};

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

export function EnrollmentSettingsForm({
  tuitionPlans: initialPlans,
  schedules: initialSchedules,
  proficiencyLevels: initialProficiencyLevels,
  learningReasons: initialLearningReasons,
  batches: initialBatches,
}: {
  tuitionPlans: TuitionPlan[];
  schedules: Schedule[];
  proficiencyLevels: ChoiceOption[];
  learningReasons: ChoiceOption[];
  batches: EnrollmentBatch[];
}) {
  const router = useRouter();
  const [batches, setBatches] = useState(initialBatches);
  const [newBatchName, setNewBatchName] = useState("");
  const [batchDialogOpen, setBatchDialogOpen] = useState(false);
  const [batchDialogMode, setBatchDialogMode] = useState<"add" | "edit">("add");
  const [batchDialogTarget, setBatchDialogTarget] = useState<EnrollmentBatch | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<EnrollmentSettingsDeleteTarget | null>(null);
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
        : selectedSection === "learningReasons"
          ? learningReasons.length
          : batches.length;
  const selectedItemLimit = selectedSection === "tuition" || selectedSection === "proficiency"
    ? 20
    : selectedSection === "schedules"
      ? 50
      : selectedSection === "learningReasons" ? 30 : 1;
  const selectedAddLabel = selectedSection === "tuition"
    ? "Add plan"
    : selectedSection === "schedules"
      ? "Add schedule"
      : selectedSection === "proficiency"
        ? "Add level"
        : selectedSection === "learningReasons" ? "Add reason" : "Add batch";

  const openBatchDialog = (mode: "add" | "edit", batch?: EnrollmentBatch) => {
    setBatchDialogMode(mode);
    setBatchDialogTarget(batch ?? null);
    setNewBatchName(batch?.name ?? "");
    setBatchDialogOpen(true);
  };

  const saveBatch = async () => {
    const name = newBatchName.trim();
    if (!name) {
      toast.error("Enter a batch name before adding it.");
      return;
    }
    if (name.length > 100) {
      toast.error("Batch names must be 100 characters or fewer.");
      return;
    }
    if (batchDialogMode === "edit" && !batchDialogTarget) {
      toast.error("Select a batch to edit.");
      return;
    }
    if (savingRef.current) return;

    savingRef.current = true;
    dispatch({ type: "request-start", actionKey: `batch-${batchDialogMode}` });
    try {
      const response = await fetch("/api/admin/settings/enrollment/batch", {
        method: batchDialogMode === "edit" ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(batchDialogMode === "edit"
          ? { action: "rename", batchId: batchDialogTarget?.id, name }
          : { name }),
      });
      const result = await response.json() as { error?: string; batches?: EnrollmentBatch[] };
      if (!response.ok || !result.batches) {
        dispatch({ type: "request-fail" });
        toast.error(result.error ?? `Unable to ${batchDialogMode} the batch.`, { id: "enrollment-batch-save" });
        return;
      }

      dispatch({ type: "request-success", settings: currentSettings });
      setBatches(result.batches);
      setNewBatchName("");
      setBatchDialogOpen(false);
      setBatchDialogTarget(null);
      toast.success(batchDialogMode === "edit" ? "Batch name updated." : "Batch added successfully.", { id: "enrollment-batch-save" });
      router.refresh();
    } catch {
      dispatch({ type: "request-fail" });
      toast.error(`Unable to ${batchDialogMode} the batch. Please try again.`, { id: "enrollment-batch-save" });
    } finally {
      savingRef.current = false;
    }
  };

  const activateBatch = async (batchId: number) => {
    if (savingRef.current) return;

    savingRef.current = true;
    dispatch({ type: "request-start", actionKey: `batch-activate-${batchId}` });
    try {
      const response = await fetch("/api/admin/settings/enrollment/batch", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "activate", batchId }),
      });
      const result = await response.json() as { error?: string; batches?: EnrollmentBatch[] };
      if (!response.ok || !result.batches) {
        dispatch({ type: "request-fail" });
        toast.error(result.error ?? "Unable to activate the batch.", { id: "enrollment-batch-activate" });
        return;
      }

      dispatch({ type: "request-success", settings: currentSettings });
      setBatches(result.batches);
      toast.success("Active batch updated.", { id: "enrollment-batch-activate" });
      router.refresh();
    } catch {
      dispatch({ type: "request-fail" });
      toast.error("Unable to activate the batch. Please try again.", { id: "enrollment-batch-activate" });
    } finally {
      savingRef.current = false;
    }
  };

  const deleteBatch = async (batchId: number) => {
    if (savingRef.current) return false;

    savingRef.current = true;
    dispatch({ type: "request-start", actionKey: `batch-delete-${batchId}` });
    try {
      const response = await fetch("/api/admin/settings/enrollment/batch", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ batchId }),
      });
      const result = await response.json() as { error?: string; batches?: EnrollmentBatch[] };
      if (!response.ok || !result.batches) {
        dispatch({ type: "request-fail" });
        toast.error(result.error ?? "Unable to delete the batch.", { id: "enrollment-batch-delete" });
        return false;
      }

      dispatch({ type: "request-success", settings: currentSettings });
      setBatches(result.batches);
      toast.success("Batch deleted.", { id: "enrollment-batch-delete" });
      router.refresh();
      return true;
    } catch {
      dispatch({ type: "request-fail" });
      toast.error("Unable to delete the batch. Please try again.", { id: "enrollment-batch-delete" });
      return false;
    } finally {
      savingRef.current = false;
    }
  };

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
    if (selectedSection === "batch") {
      openBatchDialog("add");
    } else if (selectedSection === "tuition") {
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
    return persistSettings({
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
    return persistSettings({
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
    return persistSettings(category === "proficiency"
      ? { ...currentSettings, proficiencyLevels: updatedOptions }
      : { ...currentSettings, learningReasons: updatedOptions }, `option-${category}-delete-${id}`);
  };

  const requestDeletePlan = (id: number) => {
    const plan = tuitionPlans.find((item) => item.id === id);
    if (plan) setDeleteTarget({ type: "plan", id });
  };

  const requestDeleteSchedule = (id: number) => {
    const schedule = schedules.find((item) => item.id === id);
    if (schedule) setDeleteTarget({ type: "schedule", id });
  };

  const requestDeleteOption = (category: ChoiceCategory, id: number) => {
    const options = category === "proficiency" ? proficiencyLevels : learningReasons;
    const option = options.find((item) => item.id === id);
    if (option) setDeleteTarget({ type: category, id });
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;

    const deleted = deleteTarget.type === "batch"
      ? await deleteBatch(deleteTarget.id)
      : deleteTarget.type === "plan"
        ? await deletePlan(deleteTarget.id)
        : deleteTarget.type === "schedule"
          ? await deleteSchedule(deleteTarget.id)
          : await deleteOption(deleteTarget.type, deleteTarget.id);
    if (deleted) setDeleteTarget(null);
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
              disabled={saving || (selectedSection !== "batch" && selectedItemCount >= selectedItemLimit)}
              title={selectedSection !== "batch" && selectedItemCount >= selectedItemLimit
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
              <TuitionPlansSettingsSection
                plans={tuitionPlans}
                saving={saving}
                savingAction={savingAction}
                onEdit={(plan) => dispatch({ type: "open-editor", item: { type: "plan", isNew: false, value: { ...plan } } })}
                onToggle={togglePlan}
                onDelete={requestDeletePlan}
                onReorder={(sourceId, targetId) => reorderSettings("tuition", sourceId, targetId)}
              />
            )}

            {selectedSection === "schedules" && (
              <SchedulesSettingsSection
                schedules={schedules}
                saving={saving}
                savingAction={savingAction}
                onEdit={(schedule) => dispatch({ type: "open-editor", item: { type: "schedule", isNew: false, value: { ...schedule } } })}
                onToggle={toggleSchedule}
                onDelete={requestDeleteSchedule}
                onReorder={(sourceId, targetId) => reorderSettings("schedules", sourceId, targetId)}
              />
            )}

            {selectedSection === "proficiency" && (
              <OptionSettingsList
                category="proficiency"
                options={proficiencyLevels}
                saving={saving}
                savingAction={savingAction}
                onEdit={(option) => dispatch({ type: "open-editor", item: { type: "proficiency", isNew: false, value: { ...option } } })}
                onToggle={(id) => toggleOption("proficiency", id)}
                onDelete={(id) => requestDeleteOption("proficiency", id)}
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
                onDelete={(id) => requestDeleteOption("learningReason", id)}
                onReorder={(sourceId, targetId) => reorderSettings("learningReasons", sourceId, targetId)}
              />
            )}

            {selectedSection === "batch" && (
              <EnrollmentBatchesSettingsSection
                batches={batches}
                saving={saving}
                onActivate={(id) => void activateBatch(id)}
                onEdit={(batch) => openBatchDialog("edit", batch)}
                onDelete={(batch) => setDeleteTarget({ type: "batch", id: batch.id })}
              />
            )}
          </div>
        </section>
      </div>
      </fieldset>
    </div>
    <EnrollmentSettingsEditorDialog
      editingItem={editingItem}
      saving={saving}
      editingError={editingError}
      dispatch={dispatch}
      onSave={saveEditingItem}
    />
    <EnrollmentSettingsDeleteDialog
      target={deleteTarget}
      busy={saving}
      onCancel={() => setDeleteTarget(null)}
      onConfirm={() => void confirmDelete()}
    />
    <Dialog
      open={batchDialogOpen}
      onOpenChange={(open) => {
        if (!open && saving) return;
        setBatchDialogOpen(open);
      }}
    >
      <DialogContent className="w-full border border-slate-200 bg-white p-0 font-body sm:max-w-lg">
        <div className="border-b border-slate-200 px-6 pb-5 pr-12 pt-6 sm:px-7 sm:pr-14">
          <DialogHeader>
            <DialogTitle className="font-heading text-lg font-bold text-blue-950">
              {batchDialogMode === "edit" ? "Edit enrollment batch" : "Add enrollment batch"}
            </DialogTitle>
            <DialogDescription className="text-sm leading-relaxed text-slate-600">
              {batchDialogMode === "edit"
                ? "Change this batch name. Existing requests stay linked to this batch."
                : "The new batch stays inactive if another batch is active. You can activate it from the batch list."}
            </DialogDescription>
          </DialogHeader>
        </div>
        <div className="px-6 py-6 sm:px-7">
          <label className="block space-y-2 text-sm font-semibold text-slate-700">
            Batch name
            <Input
              autoFocus
              maxLength={100}
              disabled={saving}
              value={newBatchName}
              onChange={(event) => setNewBatchName(event.target.value)}
              placeholder="Enter a batch name"
              className="h-10 border-slate-300 bg-slate-50/50 text-sm focus:border-red-700 focus:ring-red-100"
            />
          </label>
        </div>
        <DialogFooter className="mx-0 mb-0 mt-0 rounded-b-xl border-t border-slate-200 bg-slate-50 px-6 py-4 sm:px-7">
          <Button
            type="button"
            disabled={saving}
            variant="outline"
            className="border-red-800 text-red-800 hover:bg-red-50 hover:text-red-900 disabled:opacity-100"
            onClick={() => setBatchDialogOpen(false)}
          >
            Cancel
          </Button>
          <Button
            type="button"
            disabled={saving}
            className="bg-red-800 text-white hover:bg-red-900 disabled:opacity-100"
            onClick={() => void saveBatch()}
          >
            {saving && <LoaderCircle size={16} className="animate-spin" aria-hidden="true" />}
            {saving ? batchDialogMode === "edit" ? "Saving..." : "Adding..." : batchDialogMode === "edit" ? "Save changes" : "Add batch"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
    </>
  );
}
