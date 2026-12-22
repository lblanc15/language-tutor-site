export type EnrollmentOptionSetting = {
  id: number;
  name: string;
  active: boolean;
  sortOrder: number;
};

export type EnrollmentTuitionPlanSetting = {
  id: number;
  name: string;
  rate: number;
  numberOfPayments: number;
  downPayment: number;
  installmentDueSessions: (number | null)[];
  featured: boolean;
  active: boolean;
  sortOrder: number;
};

export type PublicTuitionPlanSetting = Omit<
  EnrollmentTuitionPlanSetting,
  "downPayment" | "installmentDueSessions"
>;

export type EnrollmentScheduleSetting = {
  id: number;
  name: string;
  dayIds: number[];
  startTime: string;
  endTime: string;
  maxSlots: number;
  active: boolean;
  sortOrder: number;
};

export type EnrollmentBatchSummary = {
  id: number;
  name: string;
  startDate: string;
  active: boolean;
};

export type EnrollmentBatchSetting = Pick<EnrollmentBatchSummary, "id" | "name" | "startDate">;

export type EnrollmentPaymentMethodOption = {
  id: number;
  name: string;
  sortOrder: number;
};
