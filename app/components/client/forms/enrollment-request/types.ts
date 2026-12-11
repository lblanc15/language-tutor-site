import type { Dispatch, SetStateAction } from "react";
import type { UseFormReturn } from "react-hook-form";
import type {
  EnrollmentFormValues,
  EnrollmentSubmission,
  LocationCountry,
} from "@/lib/enrollment-request/schema";

export type LocationDivision = {
  id: string;
  name: string;
};

export type LocationSettlement = {
  id: string;
  name: string;
};

export type TuitionPlanSetting = {
  id: number;
  name: string;
  rate: number;
  numberOfPayments: number;
  active: boolean;
  sortOrder: number;
};

export type ScheduleSetting = {
  id: number;
  name: string;
  days: number;
  startTime: string;
  endTime: string;
  active: boolean;
  sortOrder: number;
};

export type EnrollmentOptionSetting = {
  id: number;
  name: string;
  active: boolean;
  sortOrder: number;
};

export type EnrollmentBatchSetting = {
  id: number;
  name: string;
};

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
