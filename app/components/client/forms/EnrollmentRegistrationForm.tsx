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
  getLocationCities,
  getLocationCountries,
  getLocationProvinces,
} from "@/lib/enrollment-request/locations";
import {
  enrollmentSchema,
  initialEnrollmentValues,
  type EnrollmentFormValues,
  type EnrollmentSubmission,
} from "@/lib/enrollment-request/schema";
import { isRecord, readJsonResponse } from "@/lib/utils";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, Check, LoaderCircle, Send } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { useEffect, useRef, useState } from "react";
import {
  isTurnstileConfigured,
  TurnstileWidget,
  type TurnstileWidgetHandle,
} from "@/app/components/client/TurnstileWidget";
import { ContactNotesSection } from "./enrollment-request/ContactNotesSection";
import { formatTuitionRate } from "./enrollment-request/FormPrimitives";
import { ScheduleTuitionSection } from "./enrollment-request/ScheduleTuitionSection";
import { SpanishBackgroundSection } from "./enrollment-request/SpanishBackgroundSection";
import { StudentDetailsSection } from "./enrollment-request/StudentDetailsSection";
import type {
  EnrollmentBatchSetting,
  EnrollmentOptionSetting,
  EnrollmentPaymentMethodOption,
  EnrollmentSettingsState,
  LocationState,
  ScheduleSetting,
  TuitionPlanSetting,
} from "./enrollment-request/types";

type SubmissionState = {
  error: string;
  succeeded: boolean;
  dialogOpen: boolean;
  slotStatus: "HELD" | "WAITLISTED";
};

export const EnrollmentRegistrationForm = () => {
  const router = useRouter();
  const [submission, setSubmission] = useState<SubmissionState>({
    error: "",
    succeeded: false,
    dialogOpen: false,
    slotStatus: "HELD",
  });
  const [settings, setSettings] = useState<EnrollmentSettingsState>({
    tuitionPlans: [],
    scheduleSettings: [],
    proficiencyLevels: [],
    learningReasons: [],
    paymentMethods: [],
    currentBatch: null,
  });
  const [settingsLoading, setSettingsLoading] = useState(true);
  const [settingsError, setSettingsError] = useState("");
  const [turnstileToken, setTurnstileToken] = useState("");
  const turnstileRef = useRef<TurnstileWidgetHandle | null>(null);
  const [location, setLocation] = useState<LocationState>({
    countries: [],
    mode: "loading",
    error: "",
    provinces: [],
    provinceLoading: false,
    provinceError: "",
    provincesLoadedFor: "",
    cityOptions: [],
    cityLoading: false,
    cityError: "",
  });
  const {
    error: submissionError,
    succeeded: submissionSucceeded,
    dialogOpen: successDialogOpen,
  } = submission;
  const { tuitionPlans, scheduleSettings, proficiencyLevels, learningReasons, paymentMethods, currentBatch } = settings;
  const {
    countries,
    mode: locationMode,
    provinces: provinceOptions,
    provinceError,
    provincesLoadedFor,
    cityError,
  } = location;
  const form = useForm<EnrollmentFormValues, undefined, EnrollmentSubmission>({
    resolver: zodResolver(enrollmentSchema),
    mode: "onChange",
    defaultValues: initialEnrollmentValues,
  });
  const {
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitted, isSubmitting, isValid },
  } = form;
  const values = watch();
  const selectedCountryCode = countries.find((country) => country.countryName === values.country)?.countryCode || "";
  const selectedProvinceId = provinceOptions.find((province) => province.name === values.province)?.id || "";
  const cityLocationReady = locationMode === "remote"
    && Boolean(selectedCountryCode)
    && provincesLoadedFor === selectedCountryCode
    && Boolean(selectedProvinceId);
  const useManualCity = Boolean(cityError || provinceError)
    || (
      Boolean(selectedCountryCode)
      && provincesLoadedFor === selectedCountryCode
      && provinceOptions.length === 0
    );
  const submitErrors = Object.values(errors)
    .map((error) => error?.message)
    .filter((message): message is string => typeof message === "string");

  const update = (field: keyof EnrollmentFormValues, value: string) => {
    setValue(field, value, { shouldDirty: true, shouldValidate: true });
  };

  const clearCitySelection = () => {
    setValue("cityMunicipality", "", { shouldDirty: true, shouldValidate: true });
    setLocation((current) => ({
      ...current,
      cityOptions: [],
      cityLoading: false,
      cityError: "",
    }));
  };

  useEffect(() => {
    let active = true;

    const loadLocations = async () => {
      try {
        const countries = await getLocationCountries();
        if (active) {
          setLocation((current) => ({
            ...current,
            countries,
            mode: "remote",
          }));
        }
      } catch (error) {
        if (active) {
          setLocation((current) => ({
            ...current,
            mode: "manual",
            error: error instanceof Error ? error.message : "The country list could not be loaded.",
          }));
        }
      }
    };

    const loadEnrollmentSettings = async () => {
      try {
        const response = await fetch("/api/enrollment/settings");
        if (!response.ok) {
          throw new Error("Enrollment options could not be loaded. Please try again later.");
        }
        const payload = await readJsonResponse<{
          tuitionPlans?: TuitionPlanSetting[];
          schedules?: ScheduleSetting[];
          proficiencyLevels?: EnrollmentOptionSetting[];
          learningReasons?: EnrollmentOptionSetting[];
          paymentMethods?: EnrollmentPaymentMethodOption[];
          currentBatch?: EnrollmentBatchSetting | null;
        }>(response);
        if (!payload) {
          throw new Error("Enrollment options could not be loaded. Please try again later.");
        }
        const loadedSettings = {
          tuitionPlans: payload.tuitionPlans ?? [],
          scheduleSettings: payload.schedules ?? [],
          proficiencyLevels: payload.proficiencyLevels ?? [],
          learningReasons: payload.learningReasons ?? [],
          paymentMethods: payload.paymentMethods ?? [],
          currentBatch: payload.currentBatch ?? null,
        };
        if (active) {
          setSettings(loadedSettings);
          setValue("batchId", loadedSettings.currentBatch ? String(loadedSettings.currentBatch.id) : "", { shouldValidate: true });
          const hasMissingSettings = loadedSettings.tuitionPlans.length === 0
            || loadedSettings.scheduleSettings.length === 0
            || loadedSettings.proficiencyLevels.length === 0
            || loadedSettings.learningReasons.length === 0
            || loadedSettings.paymentMethods.length === 0
            || !loadedSettings.currentBatch;
          setSettingsError(hasMissingSettings
            ? "Enrollment options are not configured. Please contact the academy."
            : "");
        }
      } catch (error) {
        if (active) {
          setSettingsError(
            error instanceof Error
              ? error.message
              : "Enrollment options could not be loaded. Please try again later.",
          );
        }
      } finally {
        if (active) {
          setSettingsLoading(false);
        }
      }
    };

    void Promise.all([loadLocations(), loadEnrollmentSettings()]);
    return () => {
      active = false;
    };
  }, [setValue]);

  useEffect(() => {
    if (locationMode !== "remote" || !selectedCountryCode) {
      setLocation((current) => ({
        ...current,
        provinces: [],
        provinceLoading: false,
        provinceError: "",
        provincesLoadedFor: "",
        cityOptions: [],
        cityLoading: false,
        cityError: "",
      }));
      return;
    }

    if (provincesLoadedFor !== selectedCountryCode) {
      setLocation((current) => ({
        ...current,
        provinces: [],
        provinceLoading: true,
        provinceError: "",
        provincesLoadedFor: "",
        cityOptions: [],
        cityLoading: false,
        cityError: "",
      }));

      let active = true;
      getLocationProvinces(selectedCountryCode)
        .then((provinces) => {
          if (active) {
            setLocation((current) => ({
              ...current,
              provinces,
              provinceLoading: false,
              provinceError: "",
              provincesLoadedFor: selectedCountryCode,
            }));
            if (provinces.length === 0) {
              setValue("province", "Not applicable", { shouldValidate: true });
            }
          }
        })
        .catch((error: unknown) => {
          if (active) {
            setLocation((current) => ({
              ...current,
              provinces: [],
              provinceLoading: false,
              provinceError: error instanceof Error ? error.message : "The state or province list could not be loaded.",
              provincesLoadedFor: selectedCountryCode,
            }));
          }
        });

      return () => {
        active = false;
      };
    }

    if (!selectedProvinceId) {
      setLocation((current) => ({
        ...current,
        cityOptions: [],
        cityLoading: false,
        cityError: "",
      }));
      return;
    }

    let active = true;
    setLocation((current) => ({
      ...current,
      cityOptions: [],
      cityLoading: true,
      cityError: "",
    }));

    getLocationCities(selectedCountryCode, selectedProvinceId)
      .then((cities) => {
        if (active) {
          setLocation((current) => ({
            ...current,
            cityOptions: cities,
            cityLoading: false,
            cityError: cities.length === 0
              ? "No settlements are listed for this region. Enter the city or municipality manually."
              : "",
          }));
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setLocation((current) => ({
            ...current,
            cityOptions: [],
            cityLoading: false,
            cityError: error instanceof Error ? error.message : "The city list could not be loaded.",
          }));
        }
      });

    return () => {
      active = false;
    };
  }, [locationMode, selectedCountryCode, provincesLoadedFor, selectedProvinceId, setValue]);

  const applicableStudyFields = values.currentStatus === "student"
    ? [values.course]
    : values.currentStatus === "working"
      ? [values.occupation]
      : values.currentStatus === "others"
        ? [values.otherStatusDetails]
        : [];
  const studentComplete = [
    values.fullName,
    values.email,
    values.mobile,
    values.country,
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
  const enrollmentIsValid = isValid;

  const onSubmit = async (data: EnrollmentSubmission) => {
    if (isTurnstileConfigured && !turnstileToken) {
      setSubmission((current) => ({
        ...current,
        error: "Please complete the verification check before submitting.",
      }));
      return;
    }

    setSubmission((current) => ({ ...current, error: "" }));

    try {
      const response = await fetch("/api/enrollment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...data,
          ...(turnstileToken ? { turnstileToken } : {}),
        }),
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

      setTurnstileToken("");
      turnstileRef.current?.reset();
      const nextSlotStatus = payload.slotStatus === "WAITLISTED" ? "WAITLISTED" : "HELD";
      setSubmission((current) => ({ ...current, succeeded: true, dialogOpen: true, slotStatus: nextSlotStatus }));
    } catch (error) {
      setTurnstileToken("");
      turnstileRef.current?.reset();
      setSubmission((current) => ({
        ...current,
        error: error instanceof Error ? error.message : "Unable to submit your enrollment request right now.",
      }));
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
        values.country,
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
  const selectedProficiency = proficiencyLevels.find((level) => level.name === values.proficiency)?.name;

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
                <dd className="text-right font-semibold text-slate-800">{selectedProficiency || "Not selected"}</dd>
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
              <span className="text-[10px] font-semibold text-slate-700">{selectedPlan?.name || "Not selected"}</span>
              <span className="text-xs font-bold text-red-700">
                {selectedPlan ? formatTuitionRate(selectedPlan.rate) : "—"}
              </span>
            </div>
          </section>
        </aside>

        <section className="relative min-w-0 rounded-xl border border-slate-300 bg-white p-4 shadow-sm sm:p-6 lg:p-8">
          {isSubmitting && (
            <div
              role="status"
              aria-live="polite"
              className="absolute inset-0 z-20 flex items-center justify-center rounded-xl bg-white/80 p-6 backdrop-blur-[1px]"
            >
              <div className="flex max-w-xs flex-col items-center gap-3 rounded-xl border border-slate-200 bg-white px-6 py-5 text-center shadow-lg">
                <span className="flex size-11 items-center justify-center rounded-full bg-red-50 text-red-800">
                  <LoaderCircle className="size-5 animate-spin" aria-hidden="true" />
                </span>
                <div className="space-y-1">
                  <p className="font-heading text-sm font-bold text-blue-950">
                    Submitting your enrollment request
                  </p>
                  <p className="font-body text-xs text-slate-500">
                    Please wait a moment while we save your application.
                  </p>
                </div>
              </div>
            </div>
          )}
          <form
            className={`space-y-6 ${isSubmitting ? "pointer-events-none select-none opacity-60" : ""}`}
            onSubmit={handleSubmit(onSubmit)}
            noValidate
            aria-busy={isSubmitting}
          >
            {settingsLoading && (
              <p role="status" className="rounded-md border border-blue-200 bg-blue-50 px-3 py-2 text-[11px] text-blue-900">
                Loading enrollment options...
              </p>
            )}
            {settingsError && (
              <p role="alert" className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-[11px] text-red-800">
                {settingsError}
              </p>
            )}
            <StudentDetailsSection
              form={form}
              values={values}
              location={location}
              cityLocationReady={cityLocationReady}
              useManualCity={useManualCity}
              setLocation={setLocation}
              clearCitySelection={clearCitySelection}
              update={update}
            />

            <SpanishBackgroundSection
              form={form}
              values={values}
              proficiencyLevels={proficiencyLevels}
              learningReasons={learningReasons}
              update={update}
            />
            <ScheduleTuitionSection
              form={form}
              values={values}
              schedules={scheduleSettings}
              tuitionPlans={tuitionPlans}
              paymentMethods={paymentMethods}
              currentBatch={currentBatch}
              update={update}
            />
            <ContactNotesSection form={form} values={values} update={update} />

            <div className="flex flex-col gap-4 border-t border-slate-200 pt-5">
              <TurnstileWidget
                ref={turnstileRef}
                theme="light"
                onVerify={(token) => setTurnstileToken(token)}
                onExpire={() => setTurnstileToken("")}
                onError={() => setTurnstileToken("")}
              />
              <div className="flex flex-col-reverse items-start justify-between gap-3 sm:flex-row sm:items-center">
                <div className="min-w-0">
                  <p className="text-[10px] text-slate-500">Fields marked with <span className="text-red-700">*</span> are required.</p>
                  <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
                    By submitting this request, you agree to our{" "}
                    <Link href="/terms" target="_blank" className="font-semibold text-blue-950 underline underline-offset-2 hover:text-red-800">
                      Terms &amp; Conditions
                    </Link>{" "}
                    and{" "}
                    <Link href="/privacy" target="_blank" className="font-semibold text-blue-950 underline underline-offset-2 hover:text-red-800">
                      Privacy Policy
                    </Link>
                    .
                  </p>
                  {isSubmitted && submitErrors.length > 0 && (
                    <p role="alert" className="mt-2 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-[11px] leading-relaxed text-red-800">
                      Please complete: {submitErrors.join(", ")}.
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
                  disabled={
                    !enrollmentIsValid ||
                    settingsLoading ||
                    Boolean(settingsError) ||
                    isSubmitting ||
                    submissionSucceeded ||
                    (isTurnstileConfigured && !turnstileToken)
                  }
                  className="h-10 shrink-0 gap-2 bg-red-800 px-5 text-xs font-bold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-500"
                >
                  {isSubmitting
                    ? <LoaderCircle size={14} className="animate-spin" aria-hidden="true" />
                    : <Send size={14} aria-hidden="true" />}
                  {isSubmitting ? "Submitting..." : submissionSucceeded ? "Request Submitted" : "Submit Enrollment Request"}
                </Button>
              </div>
            </div>
          </form>
        </section>
      </div>
      <Dialog
        open={successDialogOpen}
        onOpenChange={(open) => {
          setSubmission((current) => ({ ...current, dialogOpen: open }));
          if (!open) {
            router.push("/");
          }
        }}
      >
        <DialogContent className="border border-emerald-200 bg-white p-6 font-body sm:max-w-md">
          <DialogHeader className="items-center text-center">
            <div className="mb-1 flex size-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
              <Check size={24} strokeWidth={3} aria-hidden="true" />
            </div>
            <DialogTitle className="font-body text-lg font-bold text-blue-950">
              {submission.slotStatus === "WAITLISTED"
                ? "Added to the waitlist"
                : "Enrollment request submitted"}
            </DialogTitle>
            <DialogDescription className="font-body text-sm leading-relaxed text-slate-600">
              {submission.slotStatus === "WAITLISTED" ? (
                <>
                  Thank you, {values.fullName}. All slots for your selected schedule are currently reserved, so your request has been placed on our priority waitlist. A confirmation email has been sent to <span className="font-semibold text-blue-950">{values.email}</span>. No payment is required right now — we will email you as soon as a slot opens.
                </>
              ) : (
                <>
                  Thank you, {values.fullName}. Your enrollment request has been received. An email containing your payment instructions and secure QR payment link will arrive at <span className="font-semibold text-blue-950">{values.email}</span> shortly. Please check your inbox (and spam folder) to complete your payment.
                </>
              )}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-2 sm:justify-center">
            <Button
              type="button"
              onClick={() => {
                setSubmission((current) => ({ ...current, dialogOpen: false }));
                router.push("/");
              }}
              className="bg-red-800 text-white hover:bg-red-700"
            >
              Back to home
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </main>
  );
};