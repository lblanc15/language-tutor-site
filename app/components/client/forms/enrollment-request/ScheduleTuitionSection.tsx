import type { EnrollmentFormValues } from "@/lib/enrollment-request/schema";
import { formatEnrollmentScheduleLabel, formatEnrollmentStartDate } from "@/lib/settings/enrollment-days";
import { Field, formatTuitionRate, RadioCard, SectionHeading, selectClass, SelectControl } from "./FormPrimitives";
import type { EnrollmentBatchSetting, EnrollmentForm, EnrollmentPaymentMethodOption, ScheduleSetting, TuitionPlanSetting } from "./types";

export function ScheduleTuitionSection({
  form,
  values,
  schedules,
  tuitionPlans,
  paymentMethods,
  currentBatch,
  update,
}: {
  form: EnrollmentForm;
  values: EnrollmentFormValues;
  schedules: ScheduleSetting[];
  tuitionPlans: TuitionPlanSetting[];
  paymentMethods: EnrollmentPaymentMethodOption[];
  currentBatch: EnrollmentBatchSetting | null;
  update: (field: keyof EnrollmentFormValues, value: string) => void;
}) {
  const startDateDisplay = currentBatch
    ? currentBatch.startDate
      ? formatEnrollmentStartDate(currentBatch.startDate)
      : "To be announced"
    : "No batch configured";

  return (
    <section className="border-t border-slate-200 pt-5" aria-labelledby="schedule-tuition">
      <SectionHeading id="schedule-tuition" title="Schedule & Tuition" description="Your enrollment batch is set by the academy. Choose your class schedule, tuition plan and payment method." />
      <input type="hidden" {...form.register("batchId")} />
      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Enrollment batch" required>
          <input
            type="text"
            value={currentBatch?.name ?? "No batch configured"}
            disabled
            aria-disabled="true"
            className={`${selectClass} cursor-not-allowed bg-slate-100 text-slate-700 disabled:opacity-100`}
          />
        </Field>
        <Field label="Batch start date" required>
          <input
            type="text"
            value={startDateDisplay}
            disabled
            aria-disabled="true"
            className={`${selectClass} cursor-not-allowed bg-slate-100 text-slate-700 disabled:opacity-100`}
          />
        </Field>
      </div>
      <div className="mt-4">
        <Field label="What schedule are you applying for?" required>
          <SelectControl className={selectClass} {...form.register("schedule")} required>
            <option value="">Select an option</option>
            {schedules.map((schedule) => {
              const label = formatEnrollmentScheduleLabel(schedule);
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
              featured={plan.featured}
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
            <RadioCard key={method.id} name="paymentMethod" value={method.name} title={method.name} selected={values.paymentMethod === method.name} required onChange={(value) => update("paymentMethod", value)} />
          ))}
        </div>
      </fieldset>
    </section>
  );
}
