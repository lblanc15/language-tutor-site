import { z } from "zod";

export type LocationCountry = {
  countryCode: string;
  countryName: string;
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

const enrollmentDetailsSchema = z.object({
  fullName: z.string().trim().min(1, "Full Name"),
  email: z.string().trim().min(1, "Email Address").email("A valid Email Address"),
  mobile: z.string().trim().min(1, "Mobile Number"),
  hasDifferentViberWhatsapp: z.boolean(),
  viberWhatsapp: z.string().trim(),
  country: z.string().trim().min(1, "Country"),
  province: z.string().trim().min(1, "State / Province / Region"),
  cityMunicipality: z.string().trim().min(1, "City / Municipality"),
  facebook: facebookProfileSchema,
  currentStatus: z.string().pipe(z.enum(["student", "working", "others"], { message: "Current Situation" })),
  otherStatusDetails: z.string().trim(),
  occupation: z.string().trim(),
  course: z.string().trim(),
  proficiency: z.string().trim().min(1, "Current Spanish Level"),
  learningGoal: z.string().trim().min(1, "Reason for Learning Spanish"),
  studiedSpanish: z.string().pipe(z.enum(["yes", "no"], { message: "Previous Spanish Study" })),
  studyDetails: z.string().trim(),
  schedule: z.string().trim().min(1, "Class Schedule"),
  tuitionPlan: z.string().trim().min(1, "Tuition Plan"),
  paymentMethod: z.string().trim().min(1, "Payment Method"),
  leadSource: z.string().trim().min(1, "How You Heard About AER"),
  contactMethod: z.string().trim().min(1, "Preferred Contact Method"),
  notes: z.string().trim(),
});

function refineEnrollmentDetails(values: z.infer<typeof enrollmentDetailsSchema>, context: z.RefinementCtx) {
  if (
    values.contactMethod === "Viber / WhatsApp"
    && values.hasDifferentViberWhatsapp
    && !values.viberWhatsapp.trim()
  ) {
    context.addIssue({ code: "custom", path: ["viberWhatsapp"], message: "Viber / WhatsApp Number" });
  }
  if (values.currentStatus === "student" && !values.course.trim()) {
    context.addIssue({ code: "custom", path: ["course"], message: "Course" });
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
}

export const enrollmentSchema = z.object({
  batchId: z.string().regex(/^[1-9]\d*$/, "Enrollment Batch")
    .transform(Number)
    .refine(Number.isSafeInteger, "Enrollment Batch"),
  ...enrollmentDetailsSchema.shape,
}).superRefine(refineEnrollmentDetails);

export const enrollmentSubmissionSchema = z.object({
  batchId: z.number().int().positive().refine(Number.isSafeInteger, "Enrollment Batch"),
  turnstileToken: z.string().trim().optional(),
  ...enrollmentDetailsSchema.shape,
}).superRefine(refineEnrollmentDetails);

export type EnrollmentFormValues = z.input<typeof enrollmentSchema>;
export type EnrollmentSubmission = z.output<typeof enrollmentSchema>;

export const initialEnrollmentValues: EnrollmentFormValues = {
  batchId: "",
  fullName: "",
  email: "",
  mobile: "",
  hasDifferentViberWhatsapp: false,
  viberWhatsapp: "",
  country: "",
  province: "",
  cityMunicipality: "",
  facebook: "",
  currentStatus: "",
  otherStatusDetails: "",
  occupation: "",
  course: "",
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
