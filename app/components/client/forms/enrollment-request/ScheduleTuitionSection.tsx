import type { EnrollmentFormValues } from "@/lib/enrollment-request/schema";
import { formatEnrollmentTimeRange, formatEnrollmentWeekdays } from "@/lib/settings/enrollment-days";
import { Field, formatTuitionRate, RadioCard, SectionHeading, selectClass, SelectControl } from "./FormPrimitives";
import type { EnrollmentForm, ScheduleSetting, TuitionPlanSetting } from "./types";

const paymentMethods = ["GCash", "Maya", "Bank Transfer (BPI / BDO / UnionBank)"];

export function ScheduleTuitionSection({
  form,
  values,
  schedules,
  tuitionPlans,
  update,
}: {
  form: EnrollmentForm;
  values: EnrollmentFormValues;
  schedules: ScheduleSetting[];
  tuitionPlans: TuitionPlanSetting[];
  update: (field: keyof EnrollmentFormValues, value: string) => void;
}) {
  return (
    <section className="border-t border-slate-200 pt-5" aria-labelledby="schedule-tuition">
      <SectionHeading id="schedule-tuition" title="Schedule & Tuition" description="Choose your class schedule, tuition plan and payment method." />
      <div className="mt-4">
        <Field label="What schedule are you applying for?" required>
          <SelectControl className={selectClass} {...form.register("schedule")} required>
            <option value="">Select an option</option>
            {schedules.map((schedule) => {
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
  );
}
