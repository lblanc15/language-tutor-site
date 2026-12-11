export type TuitionPlan = {
  id: number;
  name: string;
  rate: number;
  numberOfPayments: number;
  active: boolean;
  sortOrder: number;
};

export type Schedule = {
  id: number;
  name: string;
  days: number;
  startTime: string;
  endTime: string;
  active: boolean;
  sortOrder: number;
};

export type ChoiceOption = {
  id: number;
  name: string;
  active: boolean;
  sortOrder: number;
};

export type EnrollmentBatch = {
  id: number;
  name: string;
  active: boolean;
};

export type ChoiceCategory = "proficiency" | "learningReason";
export type SettingsSection = "tuition" | "schedules" | "proficiency" | "learningReasons" | "batch";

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
  | { type: "update-plan-editor"; patch: Partial<Pick<TuitionPlan, "name" | "rate" | "numberOfPayments">> }
  | { type: "update-schedule-editor"; patch: Partial<Pick<Schedule, "name" | "days" | "startTime" | "endTime">> }
  | { type: "update-option-editor"; patch: Partial<Pick<ChoiceOption, "name">> }
  | { type: "sort-settings"; settings: EnrollmentSettingsData }
  | { type: "request-start"; actionKey: string }
  | { type: "request-fail" }
  | { type: "request-success"; settings: EnrollmentSettingsData };
