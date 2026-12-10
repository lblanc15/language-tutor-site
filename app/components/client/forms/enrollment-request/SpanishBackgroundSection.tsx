import type { EnrollmentFormValues } from "@/lib/enrollment-request/schema";
import { Field, RadioCard, SectionHeading, selectClass, SelectControl, textInputClass } from "./FormPrimitives";
import type { EnrollmentForm, EnrollmentOptionSetting } from "./types";

export function SpanishBackgroundSection({
  form,
  values,
  proficiencyLevels,
  learningReasons,
  update,
}: {
  form: EnrollmentForm;
  values: EnrollmentFormValues;
  proficiencyLevels: EnrollmentOptionSetting[];
  learningReasons: EnrollmentOptionSetting[];
  update: (field: keyof EnrollmentFormValues, value: string) => void;
}) {
  return (
    <section className="border-t border-slate-200 pt-5" aria-labelledby="spanish-background">
      <SectionHeading id="spanish-background" title="Spanish Background" description="Help us place you in the right class level and learning pace." />
      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="What is your current Spanish level?" required>
          <SelectControl className={selectClass} {...form.register("proficiency")} required>
            <option value="">Select an option</option>
            {proficiencyLevels.map((level) => (
              <option key={level.id} value={level.name}>{level.name}</option>
            ))}
          </SelectControl>
        </Field>
        <Field label="What is your main reason for learning Spanish?" required>
          <SelectControl className={selectClass} {...form.register("learningGoal")} required>
            <option value="">Select an option</option>
            {learningReasons.map((reason) => (
              <option key={reason.id} value={reason.name}>{reason.name}</option>
            ))}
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
          <input className={textInputClass} {...form.register("studyDetails")} placeholder="Enter study details" required />
        </Field>
      )}
    </section>
  );
}
