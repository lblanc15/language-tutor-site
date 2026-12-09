"use client";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  facebookProfileSchema,
  enrollmentFormReducer,
  enrollmentSchema,
  initialEnrollmentFormState,
  type EnrollmentFormValues,
  type PsgcCityMunicipality,
  type PsgcLocationData,
  type PsgcProvince,
} from "@/lib/enrollment-registration";
import { formatEnrollmentTimeRange, formatEnrollmentWeekdays } from "@/lib/settings/enrollment-days";
import { ArrowLeft, Check, ChevronDown, Send } from "lucide-react";
import Link from "next/link";
import { useEffect, useReducer, useState, type ChangeEvent, type ComponentProps, type FormEvent } from "react";

const NCR_OPTION_CODE = "__ncr__";
const INDEPENDENT_CITIES_OPTION_CODE = "__independent__";
const NCR_REGION_CODE = "130000000";
let psgcLocationRequest: Promise<PsgcLocationData> | null = null;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isPsgcProvince(value: unknown): value is PsgcProvince {
  return isRecord(value)
    && typeof value.code === "string"
    && typeof value.name === "string"
    && typeof value.regionCode === "string";
}

function isPsgcCityMunicipality(value: unknown): value is PsgcCityMunicipality {
  return isRecord(value)
    && typeof value.code === "string"
    && typeof value.name === "string"
    && (typeof value.provinceCode === "string" || value.provinceCode === false)
    && typeof value.regionCode === "string";
}

function parsePsgcList<T>(
  payload: unknown,
  isItem: (item: unknown) => item is T,
  label: string,
): T[] {
  if (!Array.isArray(payload) || !payload.every(isItem)) {
    throw new Error(`The Philippine ${label} list returned an unexpected response.`);
  }
  return payload;
}

function getPsgcLocationData() {
  if (!psgcLocationRequest) {
    psgcLocationRequest = (async () => {
      const response = await fetch("/api/locations");
      const payload: unknown = await response.json();

      if (!response.ok) {
        const message = isRecord(payload) && typeof payload.error === "string"
          ? payload.error
          : "The Philippine location lists could not be loaded.";
        throw new Error(message);
      }

      if (!isRecord(payload)) {
        throw new Error("The location route returned an unexpected response.");
      }

      return {
        provinces: parsePsgcList(payload.provinces, isPsgcProvince, "province"),
        cityMunicipalities: parsePsgcList(payload.cityMunicipalities, isPsgcCityMunicipality, "city and municipality"),
      };
    })().catch((error: unknown) => {
      psgcLocationRequest = null;
      throw error;
    });
  }

  return psgcLocationRequest;
}

type TuitionPlanSetting = {
  id: number;
  name: string;
  rate: number;
  numberOfPayments: number;
  active: boolean;
  sortOrder: number;
};

type ScheduleSetting = {
  id: number;
  name: string;
  days: number;
  startTime: string;
  endTime: string;
  active: boolean;
  sortOrder: number;
};

const fallbackTuitionPlans: TuitionPlanSetting[] = [
  { id: 1, name: "Regular Full Payment", rate: 6499, numberOfPayments: 1, active: true, sortOrder: 0 },
  { id: 2, name: "Regular Rate Installment", rate: 7499, numberOfPayments: 2, active: true, sortOrder: 1 },
  { id: 3, name: "Christmas PROMO", rate: 5999, numberOfPayments: 1, active: true, sortOrder: 2 },
];

const fallbackSchedules: ScheduleSetting[] = [];

const paymentMethods = ["GCash", "Maya", "Bank Transfer (BPI / BDO / UnionBank)"];
const contactMethods = ["Facebook Messenger", "SMS / Mobile Call", "Viber / WhatsApp", "Email"];

function formatTuitionRate(rate: number) {
  return `PHP ${rate.toLocaleString("en-PH")}`;
}

function Field({
  label,
  required = false,
  className = "",
  description,
  children,
}: {
  label: string;
  required?: boolean;
  className?: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <label className={`flex min-w-0 flex-col gap-1.5 text-xs font-semibold text-slate-800 ${className}`}>
      <span>
        {label}
        {required && <span className="text-red-700"> *</span>}
      </span>
      {description && <span className="-mt-1 text-[11px] font-normal text-slate-500">{description}</span>}
      {children}
    </label>
  );
}

function SelectControl({ children, className, ...props }: ComponentProps<"select">) {
  return (
    <span className="relative block w-full">
      <select className={className} {...props}>
        {children}
      </select>
      <ChevronDown
        className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-slate-500"
        aria-hidden="true"
      />
    </span>
  );
}

function RadioCard({
  name,
  value,
  selected,
  title,
  detail,
  required = false,
  onChange,
}: {
  name: string;
  value: string;
  selected: boolean;
  title: string;
  detail?: string;
  required?: boolean;
  onChange: (value: string) => void;
}) {
  return (
    <label className={`flex min-w-0 cursor-pointer items-start gap-2 rounded-md border p-2.5 text-xs transition-colors ${selected ? "border-blue-950 bg-blue-50/70" : "border-slate-300 bg-white hover:border-slate-400"}`}>
      <input
        type="radio"
        name={name}
        value={value}
        checked={selected}
        onChange={() => onChange(value)}
        required={required}
        className="mt-0.5 shrink-0 accent-blue-950"
      />
      <span className="min-w-0">
        <span className="block font-semibold text-slate-800">{title}</span>
        {detail && <span className="mt-0.5 block text-[11px] font-normal text-slate-500">{detail}</span>}
      </span>
    </label>
  );
}

export const EnrollmentRegistrationForm = () => {
  const [state, dispatch] = useReducer(enrollmentFormReducer, initialEnrollmentFormState);
  const [submissionPending, setSubmissionPending] = useState(false);
  const [submissionError, setSubmissionError] = useState("");
  const [submissionSucceeded, setSubmissionSucceeded] = useState(false);
  const [successDialogOpen, setSuccessDialogOpen] = useState(false);
  const [tuitionPlans, setTuitionPlans] = useState<TuitionPlanSetting[]>(fallbackTuitionPlans);
  const [scheduleSettings, setScheduleSettings] = useState<ScheduleSetting[]>(fallbackSchedules);
  const {
    values,
    provinces,
    cityMunicipalities,
    selectedProvinceCode,
    selectedCityCode,
    locationMode,
    locationError,
    submitAttempted,
    submitErrors,
  } = state;

  const update = (field: keyof EnrollmentFormValues, value: string) => {
    dispatch({ type: "update", field, value });
  };

  useEffect(() => {
    let active = true;

    const loadLocations = async () => {
      try {
        const locationData = await getPsgcLocationData();
        if (active) {
          dispatch({
            type: "locations-loaded",
            provinces: locationData.provinces,
            cityMunicipalities: locationData.cityMunicipalities,
          });
        }
      } catch (error) {
        if (active) {
          dispatch({
            type: "locations-failed",
            error: error instanceof Error ? error.message : "The Philippine province list could not be loaded.",
          });
        }
      }
    };

    void loadLocations();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;

    const loadEnrollmentSettings = async () => {
      try {
        const response = await fetch("/api/enrollment/settings");
        const payload = await response.json() as {
          tuitionPlans?: TuitionPlanSetting[];
          schedules?: ScheduleSetting[];
        };
        if (active && response.ok) {
          if (payload.tuitionPlans?.length) {
            setTuitionPlans(payload.tuitionPlans);
          }
          if (payload.schedules?.length) {
            setScheduleSettings(payload.schedules);
          }
        }
      } catch {
        // Keep the configured fallback values available if settings cannot be loaded.
      }
    };

    void loadEnrollmentSettings();
    return () => {
      active = false;
    };
  }, []);

  const handleProvinceChange = (event: ChangeEvent<HTMLSelectElement>) => {
    const code = event.target.value;
    const selectedProvince = provinces.find((province) => province.code === code);
    const displayName = code === NCR_OPTION_CODE
      ? "Metro Manila (NCR)"
      : code === INDEPENDENT_CITIES_OPTION_CODE
        ? "Independent city (no province)"
        : selectedProvince?.name || "";

    dispatch({ type: "province-changed", code, displayName });
  };

  const filteredCityMunicipalities = cityMunicipalities?.filter((city) => {
    if (selectedProvinceCode === NCR_OPTION_CODE) {
      return city.regionCode === NCR_REGION_CODE;
    }
    if (selectedProvinceCode === INDEPENDENT_CITIES_OPTION_CODE) {
      return city.provinceCode === false && city.regionCode !== NCR_REGION_CODE;
    }
    return city.provinceCode === selectedProvinceCode;
  }) || [];

  const handleCityChange = (event: ChangeEvent<HTMLSelectElement>) => {
    const code = event.target.value;
    const city = filteredCityMunicipalities.find((item) => item.code === code);
    dispatch({ type: "city-changed", code, displayName: city?.name || "" });
  };

  const applicableStudyFields = values.currentStatus === "student"
    ? [values.school]
    : values.currentStatus === "working"
      ? [values.occupation]
      : values.currentStatus === "others"
        ? [values.otherStatusDetails]
        : [];
  const studentComplete = [
    values.fullName,
    values.email,
    values.mobile,
    values.province,
    values.cityMunicipality,
    values.facebook,
    values.currentStatus,
    ...applicableStudyFields,
  ].every((value) => value.trim());
  const spanishComplete = Boolean(
    values.proficiency &&
    values.learningGoal &&
    values.studiedSpanish &&
    (values.studiedSpanish === "no" || values.studyDetails.trim()),
  );
  const scheduleComplete = Boolean(values.schedule && values.tuitionPlan && values.paymentMethod);
  const contactComplete = Boolean(values.leadSource && values.contactMethod);
  const enrollmentIsValid = enrollmentSchema.safeParse(values).success;
  const facebookValidation = facebookProfileSchema.safeParse(values.facebook);
  const facebookError = values.facebook.trim() && !facebookValidation.success
    ? facebookValidation.error.issues[0]?.message ?? "Enter a valid HTTPS Facebook profile or page link."
    : "";

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const result = enrollmentSchema.safeParse(values);
    const missing = result.success
      ? []
      : [...new Set(result.error.issues.map((issue) => issue.message))];

    dispatch({ type: "submit", errors: missing });
    if (!result.success) {
      return;
    }

    setSubmissionPending(true);
    setSubmissionError("");

    try {
      const response = await fetch("/api/enrollment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(result.data),
      });
      let payload: unknown;
      try {
        payload = await response.json();
      } catch {
        throw new Error("The server returned an unexpected response.");
      }

      if (!response.ok) {
        const message = isRecord(payload) && typeof payload.error === "string"
          ? payload.error
          : "Unable to submit your enrollment request right now.";
        throw new Error(message);
      }

      if (!isRecord(payload) || payload.success !== true) {
        throw new Error("The enrollment request returned an unexpected response.");
      }

      setSubmissionSucceeded(true);
      setSuccessDialogOpen(true);
    } catch (error) {
      setSubmissionError(
        error instanceof Error ? error.message : "Unable to submit your enrollment request right now.",
      );
    } finally {
      setSubmissionPending(false);
    }
  };

  const sections = [
    {
      label: "Student Details",
      complete: studentComplete,
      started: [
        values.fullName,
        values.email,
        values.mobile,
        values.province,
        values.cityMunicipality,
        values.facebook,
        values.currentStatus,
        ...applicableStudyFields,
      ].some((value) => value.trim()),
    },
    {
      label: "Spanish Background",
      complete: spanishComplete,
      started: Boolean(values.proficiency || values.learningGoal || values.studiedSpanish || values.studyDetails),
    },
    {
      label: "Schedule & Tuition",
      complete: scheduleComplete,
      started: Boolean(values.schedule || values.tuitionPlan || values.paymentMethod),
    },
    {
      label: "Contact & Notes",
      complete: contactComplete,
      started: Boolean(values.leadSource || values.contactMethod || values.notes),
    },
  ];

  const completedSections = sections.filter((section) => section.complete).length;
  const selectedPlan = tuitionPlans.find((plan) => plan.name === values.tuitionPlan);
  const proficiencyLabels: Record<string, string> = {
    a0: "A0 — Complete Beginner",
    a1: "A1 — Elementary",
    a2: "A2 — Pre-Intermediate",
    refresher: "Refresher",
  };

  const textInputClass = "h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-xs shadow-none outline-none placeholder:text-slate-400 focus:border-red-700 focus:ring-2 focus:ring-red-100";
  const selectClass = "h-9 w-full appearance-none rounded-md border border-slate-300 bg-white py-1 pl-2.5 pr-9 text-xs font-normal text-slate-800 outline-none transition-colors focus:border-red-700 focus:ring-2 focus:ring-red-100 disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-100 disabled:text-slate-400 disabled:opacity-70";

  return (
    <main className="min-h-screen bg-[#faf8ff] px-4 py-6 font-body text-slate-900 sm:px-6 lg:px-8 lg:py-10">
      <div className="mx-auto grid max-w-6xl grid-cols-1 items-start gap-6 lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-8">
        <aside className="lg:sticky lg:top-8">
          <Link href="/" className="mb-6 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 transition-colors hover:text-red-800">
            <ArrowLeft size={14} aria-hidden="true" />
            Back to home
          </Link>
          <h1 className="font-heading text-2xl font-bold leading-tight text-red-800">Spanish Enrollment Request</h1>
          <p className="mt-2 text-xs leading-relaxed text-slate-600">
            Apply for a comprehensive Spanish cohort in a few minutes. Tell us a little about yourself and your learning goals.
          </p>

          <div className="mt-5 border-t border-slate-300 pt-4">
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-[11px] font-bold text-slate-700">Section Status</h2>
              <span className="text-[10px] text-slate-500">{completedSections} of {sections.length} complete</span>
            </div>
            <ol className="space-y-1.5">
              {sections.map((section) => (
                <li
                  key={section.label}
                  className={`flex items-center gap-2 rounded-md border px-2.5 py-2 text-[11px] transition-colors ${
                    section.complete
                      ? "border-emerald-500 bg-emerald-50 text-emerald-800"
                      : section.started
                        ? "border-red-400 bg-red-50 text-red-800"
                        : "border-slate-300 bg-white/70 text-slate-400"
                  }`}
                >
                  <span className={`flex size-4 shrink-0 items-center justify-center rounded-full border ${section.complete ? "border-emerald-600 bg-emerald-600 text-white" : "border-current"}`}>
                    {section.complete && <Check size={10} strokeWidth={3} aria-hidden="true" />}
                  </span>
                  <span className="font-semibold">{section.label}</span>
                  <span className="ml-auto text-[9px]">{section.complete ? "Complete" : section.started ? "In progress" : "Not started"}</span>
                </li>
              ))}
            </ol>
          </div>

          <section className="mt-5 rounded-lg border border-slate-300 bg-white p-3.5" aria-labelledby="application-summary">
            <div className="flex items-center justify-between">
              <h2 id="application-summary" className="text-xs font-bold text-blue-950">Application Summary</h2>
              <span className="text-[9px] font-bold uppercase tracking-wide text-red-700">Live</span>
            </div>
            <dl className="mt-3 space-y-2 text-[10px]">
              <div className="flex justify-between gap-3">
                <dt className="text-slate-500">Level</dt>
                <dd className="text-right font-semibold text-slate-800">{proficiencyLabels[values.proficiency] || "Not selected"}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-slate-500">Schedule</dt>
                <dd className="text-right font-semibold text-slate-800">{values.schedule || "Not selected"}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-slate-500">Payment</dt>
                <dd className="text-right font-semibold text-slate-800">{selectedPlan?.name || "Not selected"}</dd>
              </div>
            </dl>
            <div className="mt-3 flex items-center justify-between border-t border-slate-200 pt-2.5">
              <span className="text-[10px] font-semibold text-slate-700">{selectedPlan?.name || "Regular Full Payment"}</span>
              <span className="text-xs font-bold text-red-700">
                {formatTuitionRate(selectedPlan?.rate ?? tuitionPlans[0]?.rate ?? 0)}
              </span>
            </div>
          </section>
        </aside>

        <section className="min-w-0 rounded-xl border border-slate-300 bg-white p-4 shadow-sm sm:p-6 lg:p-8">
          <form className="space-y-6" onSubmit={handleSubmit} noValidate aria-busy={submissionPending}>
            <section aria-labelledby="student-details">
              <SectionHeading id="student-details" title="Student Details" description="Required for official enrollment records and your Class GC invitation." />
              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="Full Name" required>
                  <input className={textInputClass} value={values.fullName} onChange={(event) => update("fullName", event.target.value)} placeholder="Enter full name" required />
                </Field>
                <Field label="Email Address" required>
                  <input className={textInputClass} type="email" value={values.email} onChange={(event) => update("email", event.target.value)} placeholder="Enter email address" required />
                </Field>
                <Field label="Mobile Number" required>
                  <input className={textInputClass} type="tel" value={values.mobile} onChange={(event) => update("mobile", event.target.value)} placeholder="Enter mobile number" required />
                </Field>
                {locationError && (
                  <p className="sm:col-span-2 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-[11px] text-amber-900" role="alert">
                    {locationError} Enter your location manually below.
                  </p>
                )}
                {locationMode === "manual" ? (
                  <>
                    <Field label="Province / Region" required>
                      <input className={textInputClass} value={values.province} onChange={(event) => update("province", event.target.value)} placeholder="Enter province or region" required />
                    </Field>
                    <Field label="City / Municipality" required>
                      <input className={textInputClass} value={values.cityMunicipality} onChange={(event) => update("cityMunicipality", event.target.value)} placeholder="Enter city or municipality" required />
                    </Field>
                  </>
                ) : (
                  <>
                    <Field label="Province / Region" required>
                      <SelectControl
                        className={selectClass}
                        value={selectedProvinceCode}
                        onChange={handleProvinceChange}
                        disabled={locationMode !== "remote"}
                        required
                      >
                        <option value="">{locationMode === "loading" ? "Loading provinces..." : "Select a province"}</option>
                        {provinces.map((province) => (
                          <option key={province.code} value={province.code}>{province.name}</option>
                        ))}
                        <option value={NCR_OPTION_CODE}>Metro Manila (NCR)</option>
                        <option value={INDEPENDENT_CITIES_OPTION_CODE}>Independent city (no province)</option>
                      </SelectControl>
                    </Field>
                    <Field label="City / Municipality" required>
                      <SelectControl
                        className={selectClass}
                        value={selectedCityCode}
                        onChange={handleCityChange}
                        disabled={!selectedProvinceCode || locationMode !== "remote"}
                        required
                      >
                        <option value="">
                          {!selectedProvinceCode
                            ? "Select a province first"
                            : filteredCityMunicipalities.length
                              ? "Select a city or municipality"
                              : "No locations found"}
                        </option>
                        {filteredCityMunicipalities.map((city) => (
                          <option key={city.code} value={city.code}>{city.name}</option>
                        ))}
                      </SelectControl>
                    </Field>
                  </>
                )}
                <Field
                  label="Facebook Profile Name or Link"
                  description="Enter a valid Facebook profile name or page link."
                  className="sm:col-span-2"
                  required
                >
                  <input
                    className={textInputClass}
                    value={values.facebook}
                    onChange={(event) => update("facebook", event.target.value)}
                    placeholder="Enter name or profile link"
                    aria-invalid={Boolean(facebookError)}
                    aria-describedby={facebookError ? "facebook-profile-error" : undefined}
                    required
                  />
                  {facebookError && (
                    <span id="facebook-profile-error" role="alert" className="text-[11px] font-normal text-red-700">
                      {facebookError}
                    </span>
                  )}
                </Field>
                <fieldset className="sm:col-span-2">
                  <legend className="mb-2 text-xs font-semibold text-slate-800">
                    Which of the following best describes your current situation? <span className="text-red-700">*</span>
                  </legend>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <RadioCard
                      name="currentStatus"
                      value="student"
                      title="Student"
                      selected={values.currentStatus === "student"}
                      required
                      onChange={(value) => update("currentStatus", value)}
                    />
                    <RadioCard
                      name="currentStatus"
                      value="working"
                      title="Working"
                      selected={values.currentStatus === "working"}
                      required
                      onChange={(value) => update("currentStatus", value)}
                    />
                    <RadioCard
                      name="currentStatus"
                      value="others"
                      title="Others"
                      selected={values.currentStatus === "others"}
                      required
                      onChange={(value) => update("currentStatus", value)}
                    />
                  </div>
                </fieldset>
                {values.currentStatus === "student" && (
                  <Field label="School" required>
                    <input className={textInputClass} value={values.school} onChange={(event) => update("school", event.target.value)} placeholder="Enter school" required />
                  </Field>
                )}
                {values.currentStatus === "working" && (
                  <Field label="Occupation" required>
                    <input className={textInputClass} value={values.occupation} onChange={(event) => update("occupation", event.target.value)} placeholder="Enter occupation" required />
                  </Field>
                )}
                {values.currentStatus === "others" && (
                  <Field label="Please describe your current situation" required>
                    <input className={textInputClass} value={values.otherStatusDetails} onChange={(event) => update("otherStatusDetails", event.target.value)} placeholder="Enter details" required />
                  </Field>
                )}
              </div>
            </section>

            <section className="border-t border-slate-200 pt-5" aria-labelledby="spanish-background">
              <SectionHeading id="spanish-background" title="Spanish Background" description="Help us place you in the right class level and learning pace." />
              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="What is your current Spanish level?" required>
                  <SelectControl className={selectClass} value={values.proficiency} onChange={(event) => update("proficiency", event.target.value)} required>
                    <option value="">Select an option</option>
                    <option value="a0">A0 — Complete Beginner</option>
                    <option value="a1">A1 — Elementary</option>
                    <option value="a2">A2 — Pre-Intermediate</option>
                    <option value="refresher">Refresher</option>
                  </SelectControl>
                </Field>
                <Field label="What is your main reason for learning Spanish?" required>
                  <SelectControl className={selectClass} value={values.learningGoal} onChange={(event) => update("learningGoal", event.target.value)} required>
                    <option value="">Select an option</option>
                    <option value="career">Career or professional growth</option>
                    <option value="travel">Travel</option>
                    <option value="abroad">Living abroad or communicating with family</option>
                    <option value="hobby">Personal growth or hobby</option>
                    <option value="other">Other</option>
                  </SelectControl>
                </Field>
              </div>
              <fieldset className="mt-4">
                <legend className="mb-2 text-xs font-semibold text-slate-800">Have you studied Spanish before? <span className="text-red-700">*</span></legend>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <RadioCard name="studiedSpanish" value="yes" title="Yes, I have" selected={values.studiedSpanish === "yes"} required onChange={(value) => update("studiedSpanish", value)} />
                  <RadioCard name="studiedSpanish" value="no" title="No, this is my first time" selected={values.studiedSpanish === "no"} required onChange={(value) => update("studiedSpanish", value)} />
                </div>
              </fieldset>
              {values.studiedSpanish === "yes" && (
                <Field label="If yes, where and how did you study Spanish?" required className="mt-4 sm:col-span-2">
                  <input className={textInputClass} value={values.studyDetails} onChange={(event) => update("studyDetails", event.target.value)} placeholder="Enter study details" required />
                </Field>
              )}
            </section>

            <section className="border-t border-slate-200 pt-5" aria-labelledby="schedule-tuition">
              <SectionHeading id="schedule-tuition" title="Schedule & Tuition" description="Choose your class schedule, tuition plan and payment method." />
              <div className="mt-4">
                <Field label="What schedule are you applying for?" required>
                  <SelectControl className={selectClass} value={values.schedule} onChange={(event) => update("schedule", event.target.value)} required>
                    <option value="">Select an option</option>
                    {scheduleSettings.map((schedule) => {
                      const label = `${schedule.name} — ${formatEnrollmentWeekdays(schedule.days)} · ${formatEnrollmentTimeRange(schedule.startTime, schedule.endTime)}`;
                      return <option key={schedule.id} value={label}>{label}</option>;
                    })}
                  </SelectControl>
                </Field>
              </div>
              <fieldset className="mt-4">
                <legend className="mb-2 text-xs font-semibold text-slate-800">Which tuition plan are you applying for? <span className="text-red-700">*</span></legend>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {tuitionPlans.map((plan) => (
                    <RadioCard
                      key={plan.id}
                      name="tuitionPlan"
                      value={plan.name}
                      selected={values.tuitionPlan === plan.name}
                      title={plan.name}
                      detail={`${formatTuitionRate(plan.rate)} · ${plan.numberOfPayments === 1 ? "Full payment" : `${plan.numberOfPayments} payments`}`}
                      required
                      onChange={(value) => update("tuitionPlan", value)}
                    />
                  ))}
                </div>
              </fieldset>
              <fieldset className="mt-4">
                <legend className="mb-2 text-xs font-semibold text-slate-800">What is your preferred payment method? <span className="text-red-700">*</span></legend>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {paymentMethods.map((method) => (
                    <RadioCard key={method} name="paymentMethod" value={method} title={method} selected={values.paymentMethod === method} required onChange={(value) => update("paymentMethod", value)} />
                  ))}
                </div>
              </fieldset>
            </section>

            <section className="border-t border-slate-200 pt-5" aria-labelledby="contact-notes">
              <SectionHeading id="contact-notes" title="Contact & Notes" description="Let us know how you found AER and the best way to reach you." />
              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="How did you hear about AER?" required>
                  <SelectControl className={selectClass} value={values.leadSource} onChange={(event) => update("leadSource", event.target.value)} required>
                    <option value="">Select an option</option>
                    <option value="facebook">Facebook</option>
                    <option value="instagram">Instagram</option>
                    <option value="google">Google search</option>
                    <option value="friend">Friend or family referral</option>
                    <option value="other">Other</option>
                  </SelectControl>
                </Field>
              </div>
              <fieldset className="mt-4">
                <legend className="mb-2 text-xs font-semibold text-slate-800">What is the best way to contact you? <span className="text-red-700">*</span></legend>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {contactMethods.map((method) => (
                    <RadioCard key={method} name="contactMethod" value={method} title={method} selected={values.contactMethod === method} required onChange={(value) => update("contactMethod", value)} />
                  ))}
                </div>
              </fieldset>
              <Field label="Questions, concerns, or anything else we should know about?" className="mt-4 sm:col-span-2">
                <textarea
                  className="min-h-24 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-normal outline-none placeholder:text-slate-400 focus:border-red-700 focus:ring-2 focus:ring-red-100"
                  value={values.notes}
                  onChange={(event) => update("notes", event.target.value)}
                  placeholder="Enter additional details"
                />
              </Field>
            </section>

            <div className="flex flex-col-reverse items-start justify-between gap-3 border-t border-slate-200 pt-5 sm:flex-row sm:items-center">
              <div className="min-w-0">
                <p className="text-[10px] text-slate-500">Fields marked with <span className="text-red-700">*</span> are required.</p>
                {submitAttempted && submitErrors.length > 0 && (
                  <p role="alert" className="mt-2 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-[11px] leading-relaxed text-red-800">
                    Please complete: {submitErrors.join(", ")}.
                  </p>
                )}
                {submissionPending && (
                  <p role="status" className="mt-2 rounded-md border border-blue-200 bg-blue-50 px-3 py-2 text-[11px] text-blue-900">
                    Submitting your enrollment request...
                  </p>
                )}
                {submissionError && (
                  <p role="alert" className="mt-2 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-[11px] text-red-800">
                    {submissionError}
                  </p>
                )}
              </div>
              <Button
                type="submit"
                disabled={!enrollmentIsValid || submissionPending || submissionSucceeded}
                className="h-10 shrink-0 gap-2 bg-red-800 px-5 text-xs font-bold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-500"
              >
                <Send size={14} aria-hidden="true" />
                {submissionPending ? "Submitting..." : submissionSucceeded ? "Request Submitted" : "Submit Enrollment Request"}
              </Button>
            </div>
          </form>
        </section>
      </div>
      <Dialog open={successDialogOpen} onOpenChange={setSuccessDialogOpen}>
        <DialogContent className="border border-emerald-200 bg-white p-6 font-body sm:max-w-md">
          <DialogHeader className="items-center text-center">
            <div className="mb-1 flex size-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
              <Check size={24} strokeWidth={3} aria-hidden="true" />
            </div>
            <DialogTitle className="font-body text-lg font-bold text-blue-950">
              Enrollment request submitted
            </DialogTitle>
            <DialogDescription className="font-body text-sm leading-relaxed text-slate-600">
              Thank you, {values.fullName}. We received your request and will contact you using your preferred method.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-2">
            <Button
              type="button"
              onClick={() => setSuccessDialogOpen(false)}
              className="bg-red-800 text-white hover:bg-red-700"
            >
              Done
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </main>
  );
};

function SectionHeading({ id, title, description }: { id: string; title: string; description: string }) {
  return (
    <header className="space-y-1">
      <h2 id={id} className="font-heading text-lg font-bold text-blue-950">{title}</h2>
      <p className="text-xs leading-relaxed text-slate-500">{description}</p>
    </header>
  );
}