import type { Dispatch, SetStateAction } from "react";
import type { UseFormReturn } from "react-hook-form";
import type {
  EnrollmentFormValues,
  EnrollmentSubmission,
  LocationCountry,
} from "@/lib/enrollment-request/schema";
import type {
  EnrollmentBatchSetting,
  EnrollmentOptionSetting,
  EnrollmentPaymentMethodOption,
  EnrollmentScheduleSetting,
  EnrollmentTuitionPlanSetting,
} from "@/lib/settings/enrollment-types";

export type LocationDivision = {
  id: string;
  name: string;
};

export type LocationSettlement = {
  id: string;
  name: string;
};

export type TuitionPlanSetting = EnrollmentTuitionPlanSetting;
export type ScheduleSetting = EnrollmentScheduleSetting;
export type { EnrollmentBatchSetting, EnrollmentOptionSetting, EnrollmentPaymentMethodOption };

export type EnrollmentForm = UseFormReturn<
  EnrollmentFormValues,
  undefined,
  EnrollmentSubmission
>;

export type EnrollmentSettingsState = {
  tuitionPlans: TuitionPlanSetting[];
  scheduleSettings: ScheduleSetting[];
  proficiencyLevels: EnrollmentOptionSetting[];
  learningReasons: EnrollmentOptionSetting[];
  paymentMethods: EnrollmentPaymentMethodOption[];
  currentBatch: EnrollmentBatchSetting | null;
};

export type LocationState = {
  countries: LocationCountry[];
  mode: "loading" | "remote" | "manual";
  error: string;
  provinces: LocationDivision[];
  provinceLoading: boolean;
  provinceError: string;
  provincesLoadedFor: string;
  cityOptions: LocationSettlement[];
  cityLoading: boolean;
  cityError: string;
};

export type SetLocationState = Dispatch<SetStateAction<LocationState>>;
