"use client";

import { useRouter } from "next/navigation";
import { useReducer, useRef, useState, type ReactNode } from "react";
import { BadgeDollarSign, CalendarDays, GraduationCap, Plus, QrCode, Target, UsersRound } from "lucide-react";
import { toast } from "sonner";
import { ADMIN_CARD_CLASS, ADMIN_PRIMARY_BUTTON_CLASS } from "@/app/admin/_components/AdminUI";
import { Button } from "@/components/ui/button";
import { readJsonResponse } from "@/lib/utils";
import { BatchSettingsDialog } from "./BatchSettingsDialog";
import {
  EnrollmentSettingsDeleteDialog,
  type EnrollmentSettingsDeleteTarget,
} from "./EnrollmentSettingsDeleteDialog";
import { EnrollmentSettingsEditorDialog } from "./EnrollmentSettingsEditorDialog";
import { OptionSettingsList } from "./EnrollmentSettingsLists";
import {
  EnrollmentBatchesSettingsSection,
  PaymentMethodsSettingsSection,
  SchedulesSettingsSection,
  TuitionPlansSettingsSection,
} from "./EnrollmentSettingsSections";
import { PaymentMethodSettingsDialog } from "./PaymentMethodSettingsDialog";
import type {
  ChoiceCategory,
  ChoiceOption,
  EditingItem,
  EnrollmentBatch,
  EnrollmentSettingsAction,
  EnrollmentSettingsData,
  PaymentMethodSetting,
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
  paymentMethods: {
    title: "Payment methods",
    description: "Manage payment method names and their private QR codes.",
    icon: <QrCode size={19} aria-hidden="true" />,
  },
  batch: {
    title: "Enrollment batches",
    description: "Add batches and choose which one is active for new requests.",
    icon: <UsersRound size={19} aria-hidden="true" />,
  },
};

const settingsSectionOrder: SettingsSection[] = ["tuition", "schedules", "proficiency", "learningReasons", "paymentMethods", "batch"];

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
    case "set-schedules":
      return { ...state, schedules: action.schedules };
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
  initialSection = "tuition",
  tuitionPlans: initialPlans,
  schedules: initialSchedules,
  proficiencyLevels: initialProficiencyLevels,
  learningReasons: initialLearningReasons,
  paymentMethods: initialPaymentMethods,
  batches: initialBatches,
  initialPaymentWindowMinutes = 2880,
  initialAcceptingEnrollments = true,
  slotSummaries = [],
}: {
  initialSection?: SettingsSection;
  tuitionPlans: TuitionPlan[];
  schedules: Schedule[];
  proficiencyLevels: ChoiceOption[];
  learningReasons: ChoiceOption[];
  paymentMethods: PaymentMethodSetting[];
  batches: EnrollmentBatch[];
  initialPaymentWindowMinutes?: number;
  initialAcceptingEnrollments?: boolean;
  slotSummaries?: Array<{ scheduleId: number; occupied: number; maxSlots: number; waitlisted: number; overCapacity: boolean }>;
}) {
  const router = useRouter();
  const [batches, setBatches] = useState(initialBatches);
  const [paymentMethods, setPaymentMethods] = useState(initialPaymentMethods);
  const [paymentWindowMinutes, setPaymentWindowMinutes] = useState(initialPaymentWindowMinutes);
  const [acceptingEnrollments, setAcceptingEnrollments] = useState(initialAcceptingEnrollments);
  const slotSummaryByScheduleId = Object.fromEntries(
    slotSummaries.map((item) => [item.scheduleId, item]),
  );
  const [paymentMethodDialogOpen, setPaymentMethodDialogOpen] = useState(false);
  const [paymentMethodDialogMode, setPaymentMethodDialogMode] = useState<"add" | "edit">("add");
  const [paymentMethodDialogTarget, setPaymentMethodDialogTarget] = useState<PaymentMethodSetting | null>(null);
  const [paymentMethodDialogError, setPaymentMethodDialogError] = useState("");
  const [newBatchName, setNewBatchName] = useState("");
  const [newBatchStartDate, setNewBatchStartDate] = useState("");
  const [batchDialogOpen, setBatchDialogOpen] = useState(false);
  const [batchDialogMode, setBatchDialogMode] = useState<"add" | "edit">("add");
  const [batchDialogTarget, setBatchDialogTarget] = useState<EnrollmentBatch | null>(null);
  const [batchDialogError, setBatchDialogError] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<EnrollmentSettingsDeleteTarget | null>(null);
  const [deleteError, setDeleteError] = useState("");
  const [state, dispatch] = useReducer(enrollmentSettingsReducer, {
    tuitionPlans: initialPlans,
    schedules: initialSchedules,
    proficiencyLevels: initialProficiencyLevels,
    learningReasons: initialLearningReasons,
    selectedSection: initialSection,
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
          : selectedSection === "paymentMethods"
            ? paymentMethods.length
            : batches.length;
  const selectedItemLimit = selectedSection === "tuition" || selectedSection === "proficiency" || selectedSection === "paymentMethods"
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
        : selectedSection === "learningReasons"
          ? "Add reason"
          : selectedSection === "paymentMethods"
            ? "Add method"
            : "Add batch";

  const selectSection = (section: SettingsSection) => {
    dispatch({ type: "select-section", section });
    const url = new URL(window.location.href);
    url.searchParams.set("section", section);
    window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
  };

  const openBatchDialog = (mode: "add" | "edit", batch?: EnrollmentBatch) => {
    setBatchDialogMode(mode);
    setBatchDialogTarget(batch ?? null);
    setNewBatchName(batch?.name ?? "");
    setNewBatchStartDate(batch?.startDate ?? "");
    setBatchDialogError("");
    setBatchDialogOpen(true);
  };

  const openDeleteDialog = (target: EnrollmentSettingsDeleteTarget) => {
    setDeleteError("");
    setDeleteTarget(target);
  };

  const closeDeleteDialog = () => {
    if (savingRef.current) return;
    setDeleteError("");
    setDeleteTarget(null);
  };

  const runMutation = async <TResult extends { error?: string }>({
    url,
    method,
    payload,
    actionKey,
    toastId,
    fallbackError,
    networkError,
    successMessage,
    errorTarget = "toast",
    awaitSortQueue = false,
    validateResponse,
    onSuccess,
  }: {
    url: string;
    method: "POST" | "PATCH" | "DELETE";
    payload: unknown;
    actionKey: string;
    toastId: string;
    fallbackError: string;
    networkError?: string;
    successMessage: string;
    errorTarget?: "toast" | "editor" | "delete" | "batch";
    awaitSortQueue?: boolean;
    validateResponse?: (result: TResult | null) => boolean;
    onSuccess: (result: TResult) => Partial<EnrollmentSettingsData> | void;
  }) => {
    if (savingRef.current) return false;

    const reportError = (message: string) => {
      if (errorTarget === "editor") dispatch({ type: "editor-error", error: message });
      else if (errorTarget === "delete") setDeleteError(message);
      else if (errorTarget === "batch") setBatchDialogError(message);
      toast.error(message, { id: toastId });
      return false;
    };

    if (errorTarget === "batch") setBatchDialogError("");
    if (errorTarget === "delete") setDeleteError("");

    savingRef.current = true;
    sortVersionRef.current += 1;
    dispatch({ type: "request-start", actionKey });

    try {
      if (awaitSortQueue) await sortSaveQueueRef.current;

      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await readJsonResponse<TResult>(response);
      const valid = validateResponse ? validateResponse(result) : true;
      if (!response.ok || !result || !valid) {
        dispatch({ type: "request-fail" });
        return reportError(result?.error ?? fallbackError);
      }

      const settingsPatch = onSuccess(result) ?? {};
      dispatch({ type: "request-success", settings: settingsPatch });
      toast.success(successMessage, { id: toastId });
      router.refresh();
      return true;
    } catch {
      dispatch({ type: "request-fail" });
      return reportError(networkError ?? fallbackError);
    } finally {
      savingRef.current = false;
    }
  };

  const runQueuedSort = <TResult extends { error?: string }>({
    applyOptimistic,
    revertOptimistic,
    url,
    method,
    payload,
    actionKey,
    fallbackError,
    onSuccess,
  }: {
    applyOptimistic: () => void;
    revertOptimistic: () => void;
    url: string;
    method: "POST" | "PATCH";
    payload: unknown;
    actionKey: string;
    fallbackError: string;
    onSuccess?: (result: TResult, isLatest: () => boolean) => void;
  }) => {
    if (savingRef.current) return;

    const version = ++sortVersionRef.current;
    const isLatest = () => sortVersionRef.current === version;
    savingRef.current = true;
    dispatch({ type: "request-start", actionKey });
    applyOptimistic();

    const request = sortSaveQueueRef.current.then(async () => {
      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await readJsonResponse<TResult>(response);
      if (!response.ok || !result) {
        throw new Error(result?.error ?? fallbackError);
      }
      onSuccess?.(result, isLatest);
    });

    sortSaveQueueRef.current = request.catch(() => undefined);
    void request
      .catch((error: unknown) => {
        if (isLatest()) revertOptimistic();
        toast.error(
          error instanceof Error ? error.message : `${fallbackError} Please try again.`,
          { id: "enrollment-settings-sort" },
        );
      })
      .finally(() => {
        savingRef.current = false;
        dispatch({ type: "request-fail" });
      });
  };

  const saveBatch = async () => {
    const name = newBatchName.trim();
    if (!name) {
      setBatchDialogError("Enter a batch name before saving.");
      return;
    }
    if (name.length > 100) {
      setBatchDialogError("Batch names must be 100 characters or fewer.");
      return;
    }
    const startDate = newBatchStartDate.trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate)) {
      setBatchDialogError("Select a batch start date before saving.");
      return;
    }
    if (batchDialogMode === "edit" && !batchDialogTarget) {
      setBatchDialogError("Select a batch to edit.");
      return;
    }

    await runMutation<{ error?: string; batches?: EnrollmentBatch[] }>({
      url: "/api/admin/settings/enrollment/batch",
      method: batchDialogMode === "edit" ? "PATCH" : "POST",
      payload: batchDialogMode === "edit"
        ? { action: "rename", batchId: batchDialogTarget?.id, name, startDate }
        : { name, startDate },
      actionKey: `batch-${batchDialogMode}`,
      toastId: "enrollment-batch-save",
      fallbackError: `Unable to ${batchDialogMode} the batch.`,
      networkError: `Unable to ${batchDialogMode} the batch. Please try again.`,
      successMessage: batchDialogMode === "edit" ? "Batch updated." : "Batch added successfully.",
      errorTarget: "batch",
      validateResponse: (result) => Boolean(result?.batches),
      onSuccess: (result) => {
        setBatches(result.batches!);
        setNewBatchName("");
        setNewBatchStartDate("");
        setBatchDialogError("");
        setBatchDialogOpen(false);
        setBatchDialogTarget(null);
      },
    });
  };

  const saveBatchStartDate = (batchId: number, startDate: string) => {
    const trimmed = startDate.trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
      toast.error("Select a batch start date before saving.", { id: "enrollment-batch-start-date" });
      return Promise.resolve(false);
    }
    return runMutation<{ error?: string; batches?: EnrollmentBatch[] }>({
      url: "/api/admin/settings/enrollment/batch",
      method: "PATCH",
      payload: { action: "set-start-date", batchId, startDate: trimmed },
      actionKey: "batch-start-date",
      toastId: "enrollment-batch-start-date",
      fallbackError: "Unable to save the batch start date.",
      networkError: "Unable to save the batch start date. Please try again.",
      successMessage: "Batch start date updated.",
      validateResponse: (result) => Boolean(result?.batches),
      onSuccess: (result) => {
        setBatches(result.batches!);
      },
    });
  };

  const savePaymentWindowMinutes = (minutes: number) =>
    runMutation<{ error?: string; paymentWindowMinutes?: number }>({
      url: "/api/admin/settings/enrollment/slot-window",
      method: "PATCH",
      payload: { paymentWindowMinutes: minutes },
      actionKey: "slot-window-minutes",
      toastId: "enrollment-slot-window",
      fallbackError: "Unable to save the payment deadline.",
      networkError: "Unable to save the payment deadline. Please try again.",
      successMessage: "Payment deadline updated.",
      validateResponse: (result) => typeof result?.paymentWindowMinutes === "number",
      onSuccess: (result) => {
        setPaymentWindowMinutes(result.paymentWindowMinutes!);
      },
    });

  const toggleAcceptingEnrollments = () => {
    const nextValue = !acceptingEnrollments;
    void runMutation<{ error?: string; acceptingEnrollments?: boolean }>({
      url: "/api/admin/settings/enrollment/slot-window",
      method: "PATCH",
      payload: { acceptingEnrollments: nextValue },
      actionKey: "toggle-accepting-enrollments",
      toastId: "enrollment-accepting-toggle",
      fallbackError: "Unable to update enrollment availability.",
      networkError: "Unable to update enrollment availability. Please try again.",
      successMessage: nextValue
        ? "Enrollment is now open to the public."
        : "Enrollment is now closed to the public.",
      validateResponse: (result) => typeof result?.acceptingEnrollments === "boolean",
      onSuccess: (result) => {
        setAcceptingEnrollments(result.acceptingEnrollments!);
      },
    });
  };

  const saveScheduleGeneralSettings = async (updates: {
    batchStartDate?: { batchId: number; startDate: string };
    paymentWindowMinutes?: number;
  }) => {
    if (updates.batchStartDate) {
      const ok = await saveBatchStartDate(updates.batchStartDate.batchId, updates.batchStartDate.startDate);
      if (!ok) return;
    }
    if (typeof updates.paymentWindowMinutes === "number") {
      await savePaymentWindowMinutes(updates.paymentWindowMinutes);
    }
  };

  const activateBatch = (batchId: number) =>
    runMutation<{ error?: string; batches?: EnrollmentBatch[] }>({
      url: "/api/admin/settings/enrollment/batch",
      method: "PATCH",
      payload: { action: "activate", batchId },
      actionKey: `batch-activate-${batchId}`,
      toastId: "enrollment-batch-activate",
      fallbackError: "Unable to activate the batch.",
      networkError: "Unable to activate the batch. Please try again.",
      successMessage: "Active batch updated.",
      validateResponse: (result) => Boolean(result?.batches),
      onSuccess: (result) => setBatches(result.batches!),
    });

  const deleteBatch = (batchId: number) =>
    runMutation<{ error?: string; batches?: EnrollmentBatch[] }>({
      url: "/api/admin/settings/enrollment/batch",
      method: "DELETE",
      payload: { batchId },
      actionKey: `batch-delete-${batchId}`,
      toastId: "enrollment-batch-delete",
      fallbackError: "Unable to delete the batch.",
      networkError: "Unable to delete the batch. Please try again.",
      successMessage: "Batch deleted.",
      errorTarget: "delete",
      validateResponse: (result) => Boolean(result?.batches),
      onSuccess: (result) => setBatches(result.batches!),
    });

  const openPaymentMethodDialog = (mode: "add" | "edit", method?: PaymentMethodSetting) => {
    setPaymentMethodDialogMode(mode);
    setPaymentMethodDialogTarget(method ?? null);
    setPaymentMethodDialogError("");
    setPaymentMethodDialogOpen(true);
  };

  const runPaymentMethodFormMutation = async ({
    url,
    method,
    body,
    actionKey,
    toastId,
    fallbackError,
    successMessage,
    errorTarget = "toast",
  }: {
    url: string;
    method: "POST" | "PATCH" | "DELETE";
    body?: FormData;
    actionKey: string;
    toastId: string;
    fallbackError: string;
    successMessage: string;
    errorTarget?: "toast" | "dialog" | "delete";
  }) => {
    if (savingRef.current) return false;
    savingRef.current = true;
    sortVersionRef.current += 1;
    dispatch({ type: "request-start", actionKey });

    try {
      const response = await fetch(url, { method, body });
      const result = await readJsonResponse<{ error?: string; paymentMethods?: PaymentMethodSetting[] }>(response);
      if (!response.ok || !result?.paymentMethods) {
        const message = result?.error || fallbackError;
        if (errorTarget === "dialog") setPaymentMethodDialogError(message);
        else if (errorTarget === "delete") setDeleteError(message);
        toast.error(message, { id: toastId });
        dispatch({ type: "request-fail" });
        return false;
      }

      setPaymentMethods(result.paymentMethods);
      toast.success(successMessage, { id: toastId });
      dispatch({ type: "request-fail" });
      router.refresh();
      return true;
    } catch {
      if (errorTarget === "dialog") setPaymentMethodDialogError(fallbackError);
      else if (errorTarget === "delete") setDeleteError(fallbackError);
      toast.error(fallbackError, { id: toastId });
      dispatch({ type: "request-fail" });
      return false;
    } finally {
      savingRef.current = false;
    }
  };

  const savePaymentMethod = async (data: {
    name: string;
    slots: Array<{
      slotKey: string;
      kind: "down_payment" | "installment";
      tuitionPlanId: number | null;
      sequence: number;
      amount: number;
      existingQrId: number | null;
      file: File | null;
      remove: boolean;
    }>;
  }) => {
    const trimmedName = data.name.trim();
    if (!trimmedName) {
      setPaymentMethodDialogError("Please enter a payment method name.");
      return;
    }

    const formData = new FormData();
    formData.append("name", trimmedName);
    formData.append(
      "qrSlots",
      JSON.stringify(
        data.slots.map((slot) => ({
          slotKey: slot.slotKey,
          kind: slot.kind,
          tuitionPlanId: slot.tuitionPlanId,
          sequence: slot.sequence,
          amount: slot.amount,
          existingQrId: slot.existingQrId,
          remove: slot.remove,
        })),
      ),
    );
    for (const slot of data.slots) {
      if (slot.file) {
        formData.append(`qrFile:${slot.slotKey}`, slot.file);
      }
    }

    const isAdd = paymentMethodDialogMode === "add";
    const ok = await runPaymentMethodFormMutation({
      url: isAdd
        ? "/api/admin/settings/payment-methods"
        : `/api/admin/settings/payment-methods/${paymentMethodDialogTarget?.id}`,
      method: isAdd ? "POST" : "PATCH",
      body: formData,
      actionKey: isAdd ? "payment-method-add" : `payment-method-edit-${paymentMethodDialogTarget?.id}`,
      toastId: "enrollment-payment-method-save",
      fallbackError: "Unable to save payment method.",
      successMessage: isAdd ? "Payment method added." : "Payment method updated.",
      errorTarget: "dialog",
    });
    if (ok) setPaymentMethodDialogOpen(false);
  };

  const togglePaymentMethod = (method: PaymentMethodSetting) => {
    const formData = new FormData();
    formData.append("active", String(!method.active));
    void runPaymentMethodFormMutation({
      url: `/api/admin/settings/payment-methods/${method.id}`,
      method: "PATCH",
      body: formData,
      actionKey: `payment-method-toggle-${method.id}`,
      toastId: "enrollment-payment-method-toggle",
      fallbackError: "Unable to update payment method.",
      successMessage: `${method.name} ${!method.active ? "activated" : "deactivated"}.`,
    });
  };

  const deletePaymentMethod = (id: number) =>
    runPaymentMethodFormMutation({
      url: `/api/admin/settings/payment-methods/${id}`,
      method: "DELETE",
      actionKey: `payment-method-delete-${id}`,
      toastId: "enrollment-payment-method-delete",
      fallbackError: "Unable to delete payment method.",
      successMessage: "Payment method deleted.",
      errorTarget: "delete",
    });

  const addSelectedSetting = () => {
    if (selectedSection === "batch") {
      openBatchDialog("add");
    } else if (selectedSection === "paymentMethods") {
      openPaymentMethodDialog("add");
    } else if (selectedSection === "tuition") {
      dispatch({ type: "open-editor", item: {
        type: "plan",
        isNew: true,
        value: { id: Date.now(), name: "", rate: 0, numberOfPayments: 1, downPayment: 0, installmentDueSessions: [], featured: false, active: true, sortOrder: tuitionPlans.length },
      } });
    } else if (selectedSection === "schedules") {
      dispatch({ type: "open-editor", item: {
        type: "schedule",
        isNew: true,
        value: { id: Date.now(), name: "", dayIds: [], startTime: "", endTime: "", maxSlots: 10, active: true, sortOrder: schedules.length },
      } });
    } else {
      const category: ChoiceCategory = selectedSection === "proficiency" ? "proficiency" : "learningReason";
      const options = category === "proficiency" ? proficiencyLevels : learningReasons;
      dispatch({ type: "open-editor", item: {
        type: category,
        isNew: true,
        value: { id: Date.now(), name: "", active: true, sortOrder: options.length },
      } });
    }
  };

  const persistSettings = async (
    settings: Pick<EnrollmentSettingsData, "tuitionPlans" | "proficiencyLevels" | "learningReasons">,
    actionKey: string,
    errorTarget: "toast" | "editor" | "delete" = "toast",
  ) => {
    const failClient = (message: string) => {
      if (errorTarget === "editor") dispatch({ type: "editor-error", error: message });
      else if (errorTarget === "delete") setDeleteError(message);
      toast.error(message, { id: "enrollment-settings-save" });
      return false;
    };

    if (settings.tuitionPlans.length > 20 || settings.proficiencyLevels.length > 20 || settings.learningReasons.length > 30) {
      return failClient("This category has reached its maximum number of items.");
    }
    if (
      (settings.proficiencyLevels.length > 0 && !settings.proficiencyLevels.some((option) => option.active))
      || (settings.learningReasons.length > 0 && !settings.learningReasons.some((option) => option.active))
    ) {
      return failClient("At least one Spanish level and one learning reason must remain active.");
    }

    return runMutation<{
      error?: string;
      tuitionPlans?: TuitionPlan[];
      proficiencyLevels?: ChoiceOption[];
      learningReasons?: ChoiceOption[];
    }>({
      url: "/api/admin/settings/enrollment",
      method: "POST",
      payload: settings,
      actionKey,
      toastId: "enrollment-settings-save",
      fallbackError: "Unable to save enrollment settings. Please try again.",
      successMessage: "Enrollment settings saved successfully.",
      errorTarget,
      awaitSortQueue: true,
      onSuccess: (result) => ({
        tuitionPlans: result.tuitionPlans ?? settings.tuitionPlans,
        proficiencyLevels: result.proficiencyLevels ?? settings.proficiencyLevels,
        learningReasons: result.learningReasons ?? settings.learningReasons,
      }),
    });
  };

  const reorderSettings = (section: SettingsSection, sourceId: number, targetId: number) => {
    if (savingRef.current) return;

    if (section === "schedules") {
      const reordered = reorderById(schedules, sourceId, targetId);
      if (reordered === schedules) return;
      const previousSchedules = schedules;
      runQueuedSort<{ error?: string; schedules?: Schedule[] }>({
        applyOptimistic: () => dispatch({ type: "set-schedules", schedules: reordered }),
        revertOptimistic: () => dispatch({ type: "set-schedules", schedules: previousSchedules }),
        url: "/api/admin/settings/enrollment/schedule",
        method: "PATCH",
        payload: { action: "reorder", scheduleIds: reordered.map((s) => s.id) },
        actionKey: `reorder-schedules-${sourceId}`,
        fallbackError: "Unable to save the new schedule order.",
        onSuccess: (result, isLatest) => {
          if (result.schedules && isLatest()) {
            dispatch({ type: "set-schedules", schedules: result.schedules });
          }
        },
      });
      return;
    }

    const nextSettings: EnrollmentSettingsData | null = section === "tuition"
      ? (() => {
          const reordered = reorderById(tuitionPlans, sourceId, targetId);
          return reordered === tuitionPlans ? null : { ...currentSettings, tuitionPlans: reordered };
        })()
      : (() => {
          const options = section === "proficiency" ? proficiencyLevels : learningReasons;
          const reordered = reorderById(options, sourceId, targetId);
          if (reordered === options) return null;
          return section === "proficiency"
            ? { ...currentSettings, proficiencyLevels: reordered }
            : { ...currentSettings, learningReasons: reordered };
        })();

    if (!nextSettings) return;
    const previousSettings = currentSettings;
    runQueuedSort<{
      error?: string;
      tuitionPlans?: TuitionPlan[];
      proficiencyLevels?: ChoiceOption[];
      learningReasons?: ChoiceOption[];
    }>({
      applyOptimistic: () => dispatch({ type: "sort-settings", settings: nextSettings }),
      revertOptimistic: () => dispatch({ type: "sort-settings", settings: previousSettings }),
      url: "/api/admin/settings/enrollment",
      method: "POST",
      payload: {
        tuitionPlans: nextSettings.tuitionPlans,
        proficiencyLevels: nextSettings.proficiencyLevels,
        learningReasons: nextSettings.learningReasons,
      },
      actionKey: `reorder-${section}-${sourceId}`,
      fallbackError: "Unable to save the new item order.",
      onSuccess: (result, isLatest) => {
        if (!isLatest()) return;
        dispatch({
          type: "sort-settings",
          settings: {
            ...nextSettings,
            tuitionPlans: result.tuitionPlans ?? nextSettings.tuitionPlans,
            proficiencyLevels: result.proficiencyLevels ?? nextSettings.proficiencyLevels,
            learningReasons: result.learningReasons ?? nextSettings.learningReasons,
          },
        });
      },
    });
  };

  const toggleSchedule = (id: number) =>
    runMutation<{ error?: string; schedules?: Schedule[] }>({
      url: "/api/admin/settings/enrollment/schedule",
      method: "PATCH",
      payload: { action: "toggle", scheduleId: id },
      actionKey: `schedule-toggle-${id}`,
      toastId: "enrollment-schedule-toggle",
      fallbackError: "Unable to update the schedule.",
      networkError: "Unable to update the schedule. Please try again.",
      successMessage: "Schedule status updated.",
      awaitSortQueue: true,
      validateResponse: (result) => Boolean(result?.schedules),
      onSuccess: (result) => ({ schedules: result.schedules }),
    });

  const deleteSchedule = (id: number) =>
    runMutation<{ error?: string; schedules?: Schedule[] }>({
      url: "/api/admin/settings/enrollment/schedule",
      method: "DELETE",
      payload: { scheduleId: id },
      actionKey: `schedule-delete-${id}`,
      toastId: "enrollment-schedule-delete",
      fallbackError: "Unable to delete the schedule.",
      networkError: "Unable to delete the schedule. Please try again.",
      successMessage: "Schedule deleted.",
      errorTarget: "delete",
      awaitSortQueue: true,
      validateResponse: (result) => Boolean(result?.schedules),
      onSuccess: (result) => ({ schedules: result.schedules }),
    });

  const toggleOption = (category: ChoiceCategory, id: number) => {
    const options = category === "proficiency" ? proficiencyLevels : learningReasons;
    const selectedOption = options.find((option) => option.id === id);
    if (selectedOption?.active && options.filter((option) => option.active).length === 1) return;

    const updatedOptions = options.map((option) =>
      option.id === id ? { ...option, active: !option.active } : option);
    void persistSettings(category === "proficiency"
      ? { tuitionPlans, proficiencyLevels: updatedOptions, learningReasons }
      : { tuitionPlans, proficiencyLevels, learningReasons: updatedOptions }, `option-${category}-toggle-${id}`);
  };

  const deleteOption = (category: ChoiceCategory, id: number) => {
    const updatedOptions = (category === "proficiency" ? proficiencyLevels : learningReasons)
      .filter((option) => option.id !== id);
    return persistSettings(category === "proficiency"
      ? { tuitionPlans, proficiencyLevels: updatedOptions, learningReasons }
      : { tuitionPlans, proficiencyLevels, learningReasons: updatedOptions }, `option-${category}-delete-${id}`, "delete");
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;

    const deleted = deleteTarget.type === "batch"
      ? await deleteBatch(deleteTarget.id)
      : deleteTarget.type === "paymentMethod"
        ? await deletePaymentMethod(deleteTarget.id)
        : deleteTarget.type === "plan"
          ? await persistSettings({
              tuitionPlans: tuitionPlans.filter((plan) => plan.id !== deleteTarget.id),
              proficiencyLevels,
              learningReasons,
            }, `plan-delete-${deleteTarget.id}`, "delete")
          : deleteTarget.type === "schedule"
            ? await deleteSchedule(deleteTarget.id)
            : await deleteOption(deleteTarget.type, deleteTarget.id);
    if (deleted) closeDeleteDialog();
  };

  const saveEditingItem = async () => {
    if (!editingItem) return;
    dispatch({ type: "editor-error", error: "" });

    const trimmedName = editingItem.value.name.trim();
    if (!trimmedName) {
      dispatch({ type: "editor-error", error: "Enter a name before saving." });
      return;
    }

    if (editingItem.type === "plan") {
      if (trimmedName.length > 100) {
        dispatch({ type: "editor-error", error: "Plan names must be 100 characters or fewer." });
        return;
      }
      if (!Number.isInteger(editingItem.value.rate) || editingItem.value.rate < 1) {
        dispatch({ type: "editor-error", error: "Enter a valid rate greater than zero." });
        return;
      }
      if (!Number.isInteger(editingItem.value.numberOfPayments) || editingItem.value.numberOfPayments < 1 || editingItem.value.numberOfPayments > 12) {
        dispatch({ type: "editor-error", error: "Enter a payment count between 1 and 12." });
        return;
      }
      const downPayment = editingItem.value.numberOfPayments > 1 ? editingItem.value.downPayment : 0;
      if (!Number.isInteger(downPayment) || downPayment < 0 || downPayment > editingItem.value.rate) {
        dispatch({ type: "editor-error", error: "Down payment must be between 0 and the tuition rate." });
        return;
      }
      const installmentDueSessions = editingItem.value.numberOfPayments > 1
        ? Array.from({ length: editingItem.value.numberOfPayments }, (_, idx) => {
            const val = editingItem.value.installmentDueSessions[idx];
            return typeof val === "number" && val > 0 ? val : null;
          })
        : [];
      if (installmentDueSessions.some((val) => val !== null && (!Number.isInteger(val) || val < 1 || val > 200))) {
        dispatch({ type: "editor-error", error: "Installment due sessions must be whole numbers between 1 and 200." });
        return;
      }

      const item = { ...editingItem.value, name: trimmedName, downPayment, installmentDueSessions };
      await persistSettings({
        tuitionPlans: editingItem.isNew
          ? [...tuitionPlans, item]
          : tuitionPlans.map((plan) => plan.id === item.id ? item : plan),
        proficiencyLevels,
        learningReasons,
      }, "editor-save", "editor");
      return;
    }

    if (editingItem.type === "schedule") {
      const { dayIds, startTime, endTime, maxSlots } = editingItem.value;
      if (trimmedName.length > 150) {
        dispatch({ type: "editor-error", error: "Schedule names must be 150 characters or fewer." });
        return;
      }
      if (!Number.isInteger(maxSlots) || maxSlots < 1 || maxSlots > 500) {
        dispatch({ type: "editor-error", error: "Enter a required slot limit between 1 and 500." });
        return;
      }
      if (dayIds.length === 0) {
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

      await runMutation<{ error?: string; schedules?: Schedule[] }>({
        url: "/api/admin/settings/enrollment/schedule",
        method: editingItem.isNew ? "POST" : "PATCH",
        payload: editingItem.isNew
          ? { name: trimmedName, dayIds, startTime, endTime, maxSlots }
          : { action: "update", scheduleId: editingItem.value.id, name: trimmedName, dayIds, startTime, endTime, maxSlots },
        actionKey: "editor-save",
        toastId: "enrollment-schedule-save",
        fallbackError: "Unable to save the class schedule.",
        networkError: "Unable to save the class schedule. Please try again.",
        successMessage: editingItem.isNew ? "Class schedule added." : "Class schedule updated.",
        errorTarget: "editor",
        awaitSortQueue: true,
        validateResponse: (result) => Boolean(result?.schedules),
        onSuccess: (result) => ({ schedules: result.schedules }),
      });
      return;
    }

    const options = editingItem.type === "proficiency" ? proficiencyLevels : learningReasons;
    if (options.some((option) => option.id !== editingItem.value.id && option.name.trim().toLocaleLowerCase() === trimmedName.toLocaleLowerCase())) {
      dispatch({ type: "editor-error", error: "An option with this name already exists." });
      return;
    }

    const item = { ...editingItem.value, name: trimmedName };
    const updatedOptions = editingItem.isNew
      ? [...options, item]
      : options.map((option) => option.id === item.id ? item : option);
    await persistSettings(editingItem.type === "proficiency"
      ? { tuitionPlans, proficiencyLevels: updatedOptions, learningReasons }
      : { tuitionPlans, proficiencyLevels, learningReasons: updatedOptions }, "editor-save", "editor");
  };

  return (
    <>
      <div className="mt-6 w-full space-y-5 font-body">
        <fieldset
          disabled={saving}
          aria-busy={saving}
          className="m-0 min-w-0 border-0 p-0 [&_button:disabled]:opacity-100"
        >
          <div className={`mb-5 flex flex-col gap-3 rounded-xl border px-4 py-3 sm:flex-row sm:items-center sm:justify-between ${
            acceptingEnrollments
              ? "border-emerald-200 bg-emerald-50/60"
              : "border-amber-200 bg-amber-50/70"
          }`}>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className={`size-2 rounded-full ${acceptingEnrollments ? "bg-emerald-600" : "bg-amber-600"}`} aria-hidden="true" />
                <p className="font-heading text-sm font-bold text-blue-950">
                  {acceptingEnrollments ? "Accepting enrollment requests" : "Enrollment is paused"}
                </p>
              </div>
              <p className="mt-0.5 text-xs text-slate-600">
                {acceptingEnrollments
                  ? "The public enrollment form and registration buttons are currently live."
                  : "The public enrollment form is hidden and displays a closed notice while you configure settings."}
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={saving}
              onClick={toggleAcceptingEnrollments}
              className={`h-8 shrink-0 rounded-lg px-3 text-xs font-semibold ${
                acceptingEnrollments
                  ? "border-slate-300 bg-white text-slate-700 hover:border-amber-300 hover:bg-amber-50 hover:text-amber-900"
                  : "border-emerald-300 bg-emerald-700 text-white hover:bg-emerald-800"
              }`}
            >
              {savingAction === "toggle-accepting-enrollments"
                ? "Updating..."
                : acceptingEnrollments
                  ? "Close enrollment"
                  : "Open enrollment"}
            </Button>
          </div>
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
                    onClick={() => selectSection(section)}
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
              className={`min-w-0 overflow-hidden ${ADMIN_CARD_CLASS} lg:col-span-2`}
            >
              <header className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-red-50 text-red-800">
                    {selectedSectionInfo.icon}
                  </span>
                  <div className="min-w-0">
                    <h2 id="enrollment-settings-panel-heading" className="font-heading text-base font-bold leading-5 text-blue-950">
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
                  className={`h-9 shrink-0 gap-2 rounded-lg px-3 ${ADMIN_PRIMARY_BUTTON_CLASS}`}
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
                    onToggle={(id) => void persistSettings({
                      tuitionPlans: tuitionPlans.map((plan) => plan.id === id ? { ...plan, active: !plan.active } : plan),
                      proficiencyLevels,
                      learningReasons,
                    }, `plan-toggle-${id}`)}
                    onSetFeatured={(id) => void persistSettings({
                      tuitionPlans: tuitionPlans.map((plan) => ({ ...plan, featured: plan.id === id })),
                      proficiencyLevels,
                      learningReasons,
                    }, `plan-feature-${id}`)}
                    onDelete={(id) => {
                      const plan = tuitionPlans.find((item) => item.id === id);
                      if (plan) openDeleteDialog({ type: "plan", id });
                    }}
                    onReorder={(sourceId, targetId) => reorderSettings("tuition", sourceId, targetId)}
                  />
                )}

                {selectedSection === "schedules" && (
                  <SchedulesSettingsSection
                    schedules={schedules}
                    activeBatch={batches.find((batch) => batch.active) ?? null}
                    paymentWindowMinutes={paymentWindowMinutes}
                    slotSummaryByScheduleId={slotSummaryByScheduleId}
                    saving={saving}
                    savingAction={savingAction}
                    onEdit={(schedule) => dispatch({ type: "open-editor", item: { type: "schedule", isNew: false, value: { ...schedule, dayIds: [...schedule.dayIds] } } })}
                    onToggle={(id) => void toggleSchedule(id)}
                    onDelete={(id) => {
                      const schedule = schedules.find((item) => item.id === id);
                      if (schedule) openDeleteDialog({ type: "schedule", id });
                    }}
                    onReorder={(sourceId, targetId) => reorderSettings("schedules", sourceId, targetId)}
                    onSaveScheduleSettings={(updates) => void saveScheduleGeneralSettings(updates)}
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
                    onDelete={(id) => {
                      const option = proficiencyLevels.find((item) => item.id === id);
                      if (option) openDeleteDialog({ type: "proficiency", id });
                    }}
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
                    onDelete={(id) => {
                      const option = learningReasons.find((item) => item.id === id);
                      if (option) openDeleteDialog({ type: "learningReason", id });
                    }}
                    onReorder={(sourceId, targetId) => reorderSettings("learningReasons", sourceId, targetId)}
                  />
                )}

                {selectedSection === "paymentMethods" && (
                  <PaymentMethodsSettingsSection
                    methods={paymentMethods}
                    saving={saving}
                    savingAction={savingAction}
                    onToggle={togglePaymentMethod}
                    onEdit={(method) => openPaymentMethodDialog("edit", method)}
                    onDelete={(method) => openDeleteDialog({ type: "paymentMethod", id: method.id })}
                  />
                )}

                {selectedSection === "batch" && (
                  <EnrollmentBatchesSettingsSection
                    batches={batches}
                    saving={saving}
                    savingAction={savingAction}
                    onActivate={(id) => void activateBatch(id)}
                    onEdit={(batch) => openBatchDialog("edit", batch)}
                    onDelete={(batch) => openDeleteDialog({ type: "batch", id: batch.id })}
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
        onSave={() => void saveEditingItem()}
      />
      <EnrollmentSettingsDeleteDialog
        target={deleteTarget}
        busy={saving}
        error={deleteError}
        onCancel={closeDeleteDialog}
        onConfirm={() => void confirmDelete()}
      />
      <BatchSettingsDialog
        open={batchDialogOpen}
        mode={batchDialogMode}
        name={newBatchName}
        startDate={newBatchStartDate}
        error={batchDialogError}
        saving={saving}
        onNameChange={(name) => {
          setNewBatchName(name);
          setBatchDialogError("");
        }}
        onStartDateChange={(startDate) => {
          setNewBatchStartDate(startDate);
          setBatchDialogError("");
        }}
        onClose={() => {
          setBatchDialogError("");
          setBatchDialogOpen(false);
        }}
        onSave={() => void saveBatch()}
      />
      <PaymentMethodSettingsDialog
        key={paymentMethodDialogOpen ? `pm-${paymentMethodDialogTarget?.id ?? "new"}` : "pm-closed"}
        open={paymentMethodDialogOpen}
        mode={paymentMethodDialogMode}
        target={paymentMethodDialogTarget}
        tuitionPlans={tuitionPlans}
        saving={saving}
        error={paymentMethodDialogError}
        onClose={() => {
          setPaymentMethodDialogError("");
          setPaymentMethodDialogOpen(false);
        }}
        onSave={(data) => void savePaymentMethod(data)}
      />
    </>
  );
}
