import type {
  EnrollmentBatchSummary,
  EnrollmentOptionSetting,
  EnrollmentScheduleSetting,
  EnrollmentTuitionPlanSetting,
} from "@/lib/settings/enrollment-types";
import type { PaymentMethodAdminSetting } from "@/lib/settings/payment-methods";

export type TuitionPlan = EnrollmentTuitionPlanSetting;
export type Schedule = EnrollmentScheduleSetting;
export type ChoiceOption = EnrollmentOptionSetting;
export type EnrollmentBatch = EnrollmentBatchSummary;
export type PaymentMethodSetting = PaymentMethodAdminSetting;

export type ChoiceCategory = "proficiency" | "learningReason";
export type SettingsSection = "tuition" | "schedules" | "proficiency" | "learningReasons" | "paymentMethods" | "batch";

export type EditingItem =
  | { type: "plan"; isNew: boolean; value: TuitionPlan }
  | { type: "schedule"; isNew: boolean; value: Schedule }
  | { type: ChoiceCategory; isNew: boolean; value: ChoiceOption };

export type EnrollmentSettingsData = {
  tuitionPlans: TuitionPlan[];
  schedules: Schedule[];
  proficiencyLevels: ChoiceOption[];
  learningReasons: ChoiceOption[];
};

export type EnrollmentSettingsAction =
  | { type: "select-section"; section: SettingsSection }
  | { type: "open-editor"; item: EditingItem }
  | { type: "close-editor" }
  | { type: "editor-error"; error: string }
  | { type: "update-plan-editor"; patch: Partial<Pick<TuitionPlan, "name" | "rate" | "numberOfPayments" | "downPayment" | "installmentDueSessions">> }
  | { type: "update-schedule-editor"; patch: Partial<Pick<Schedule, "name" | "dayIds" | "startTime" | "endTime" | "maxSlots">> }
  | { type: "update-option-editor"; patch: Partial<Pick<ChoiceOption, "name">> }
  | { type: "sort-settings"; settings: EnrollmentSettingsData }
  | { type: "set-schedules"; schedules: Schedule[] }
  | { type: "request-start"; actionKey: string }
  | { type: "request-fail" }
  | { type: "request-success"; settings: Partial<EnrollmentSettingsData> };
