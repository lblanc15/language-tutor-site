import z from "zod";

export type EnrollmentFormValues = {
  fullName: string;
  email: string;
  mobile: string;
  province: string;
  cityMunicipality: string;
  facebook: string;
  currentStatus: string;
  otherStatusDetails: string;
  occupation: string;
  school: string;
  proficiency: string;
  learningGoal: string;
  studiedSpanish: string;
  studyDetails: string;
  schedule: string;
  tuitionPlan: string;
  paymentMethod: string;
  leadSource: string;
  contactMethod: string;
  notes: string;
};

export type PsgcProvince = {
  code: string;
  name: string;
  regionCode: string;
};

export type PsgcCityMunicipality = {
  code: string;
  name: string;
  provinceCode: string | false;
  regionCode: string;
};

export type PsgcLocationData = {
  provinces: PsgcProvince[];
  cityMunicipalities: PsgcCityMunicipality[];
};

export const initialEnrollmentValues: EnrollmentFormValues = {
  fullName: "",
  email: "",
  mobile: "",
  province: "",
  cityMunicipality: "",
  facebook: "",
  currentStatus: "",
  otherStatusDetails: "",
  occupation: "",
  school: "",
  proficiency: "",
  learningGoal: "",
  studiedSpanish: "",
  studyDetails: "",
  schedule: "",
  tuitionPlan: "",
  paymentMethod: "",
  leadSource: "",
  contactMethod: "",
  notes: "",
};

export const enrollmentTuitionPlanValues = [
  "regular-full",
  "regular-installment",
  "christmas-promo",
] as const;

export const enrollmentTuitionPlanRates: Record<(typeof enrollmentTuitionPlanValues)[number], number> = {
  "regular-full": 6499,
  "regular-installment": 7499,
  "christmas-promo": 5999,
};

function isValidFacebookProfileOrName(value: string) {
  const hasScheme = /^[a-z][a-z\d+.-]*:/i.test(value);
  const isFacebookDomain =
    /^(?:[a-z0-9-]+\.)*(?:facebook\.com|fb\.com|fb\.me)(?:[/:?#]|$)/i.test(value)
    || /(?:facebook\.com|fb\.com|fb\.me)\./i.test(value);
  const hasDomainPath = /(?:^|[\s/])(?:[a-z0-9-]+\.)+[a-z]{2,}\/[^\s]*/i.test(value);
  const looksLikeUrl =
    hasScheme
    || /^www\./i.test(value)
    || isFacebookDomain
    || hasDomainPath;

  if (!looksLikeUrl) {
    return true;
  }

  try {
    const url = new URL(hasScheme ? value : `https://${value}`);
    const hostname = url.hostname.toLowerCase();
    const isFacebookHost =
      hostname === "facebook.com"
      || hostname.endsWith(".facebook.com")
      || hostname === "fb.com"
      || hostname.endsWith(".fb.com")
      || hostname === "fb.me";

    return url.protocol === "https:" && !url.username && !url.password && isFacebookHost;
  } catch {
    return false;
  }
}

export const facebookProfileSchema = z.string()
  .trim()
  .min(1, "Facebook Profile Name or Link")
  .refine(
    isValidFacebookProfileOrName,
    "Enter a valid HTTPS Facebook profile or page link, or a profile name.",
  );

export const enrollmentSchema = z.object({
  fullName: z.string().trim().min(1, "Full Name"),
  email: z.string().trim().min(1, "Email Address").email("A valid Email Address"),
  mobile: z.string().trim().min(1, "Mobile Number"),
  province: z.string().trim().min(1, "Province / Region"),
  cityMunicipality: z.string().trim().min(1, "City / Municipality"),
  facebook: facebookProfileSchema,
  currentStatus: z.enum(["student", "working", "others"], { message: "Current Situation" }),
  otherStatusDetails: z.string().trim(),
  occupation: z.string().trim(),
  school: z.string().trim(),
  proficiency: z.enum(["a0", "a1", "a2", "refresher"], { message: "Current Spanish Level" }),
  learningGoal: z.enum(["career", "travel", "abroad", "hobby", "other"], { message: "Reason for Learning Spanish" }),
  studiedSpanish: z.enum(["yes", "no"], { message: "Previous Spanish Study" }),
  studyDetails: z.string().trim(),
  schedule: z.string().trim().min(1, "Class Schedule"),
  tuitionPlan: z.enum(enrollmentTuitionPlanValues, { message: "Tuition Plan" }),
  paymentMethod: z.string().trim().min(1, "Payment Method"),
  leadSource: z.string().trim().min(1, "How You Heard About AER"),
  contactMethod: z.string().trim().min(1, "Preferred Contact Method"),
  notes: z.string().trim(),
}).superRefine((values, context) => {
  if (values.currentStatus === "student" && !values.school.trim()) {
    context.addIssue({ code: "custom", path: ["school"], message: "School" });
  }
  if (values.currentStatus === "working" && !values.occupation.trim()) {
    context.addIssue({ code: "custom", path: ["occupation"], message: "Occupation" });
  }
  if (values.currentStatus === "others" && !values.otherStatusDetails.trim()) {
    context.addIssue({ code: "custom", path: ["otherStatusDetails"], message: "Description of Current Situation" });
  }
  if (values.studiedSpanish === "yes" && !values.studyDetails.trim()) {
    context.addIssue({ code: "custom", path: ["studyDetails"], message: "Previous Spanish Study Details" });
  }
});

export type EnrollmentFormState = {
  values: EnrollmentFormValues;
  provinces: PsgcProvince[];
  cityMunicipalities: PsgcCityMunicipality[] | null;
  selectedProvinceCode: string;
  selectedCityCode: string;
  locationMode: "loading" | "remote" | "manual";
  locationError: string;
  submitAttempted: boolean;
  submitErrors: string[];
};

export type EnrollmentFormAction =
  | { type: "update"; field: keyof EnrollmentFormValues; value: string }
  | { type: "locations-loaded"; provinces: PsgcProvince[]; cityMunicipalities: PsgcCityMunicipality[] }
  | { type: "locations-failed"; error: string }
  | { type: "province-changed"; code: string; displayName: string }
  | { type: "city-changed"; code: string; displayName: string }
  | { type: "submit"; errors: string[] };

export const initialEnrollmentFormState: EnrollmentFormState = {
  values: initialEnrollmentValues,
  provinces: [],
  cityMunicipalities: null,
  selectedProvinceCode: "",
  selectedCityCode: "",
  locationMode: "loading",
  locationError: "",
  submitAttempted: false,
  submitErrors: [],
};

export function enrollmentFormReducer(state: EnrollmentFormState, action: EnrollmentFormAction): EnrollmentFormState {
  switch (action.type) {
    case "update":
      return { ...state, values: { ...state.values, [action.field]: action.value } };
    case "locations-loaded":
      return {
        ...state,
        provinces: action.provinces,
        cityMunicipalities: action.cityMunicipalities,
        locationMode: "remote",
      };
    case "locations-failed":
      return { ...state, locationMode: "manual", locationError: action.error };
    case "province-changed":
      return {
        ...state,
        selectedProvinceCode: action.code,
        selectedCityCode: "",
        values: { ...state.values, province: action.displayName, cityMunicipality: "" },
      };
    case "city-changed":
      return {
        ...state,
        selectedCityCode: action.code,
        values: { ...state.values, cityMunicipality: action.displayName },
      };
    case "submit":
      return { ...state, submitAttempted: true, submitErrors: action.errors };
  }
}
