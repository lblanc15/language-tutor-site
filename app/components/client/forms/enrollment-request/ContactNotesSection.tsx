import { Field, RadioCard, SectionHeading, selectClass, SelectControl, textInputClass } from "./FormPrimitives";
import type { EnrollmentFormValues } from "@/lib/enrollment-request/schema";
import type { EnrollmentForm } from "./types";

const contactMethods = ["Facebook Messenger", "SMS / Mobile Call", "Viber / WhatsApp", "Email"];

export function ContactNotesSection({
  form,
  values,
  update,
}: {
  form: EnrollmentForm;
  values: EnrollmentFormValues;
  update: (field: keyof EnrollmentFormValues, value: string) => void;
}) {
  return (
    <section className="border-t border-slate-200 pt-5" aria-labelledby="contact-notes">
      <SectionHeading id="contact-notes" title="Contact & Notes" description="Let us know how you found AER and the best way to reach you." />
      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="How did you hear about AER?" required>
          <SelectControl className={selectClass} {...form.register("leadSource")} required>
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
            <RadioCard
              key={method}
              name="contactMethod"
              value={method}
              title={method}
              selected={values.contactMethod === method}
              required
              onChange={(value) => {
                update("contactMethod", value);
                if (value !== "Viber / WhatsApp") {
                  form.setValue("hasDifferentViberWhatsapp", false, { shouldDirty: true, shouldValidate: true });
                  form.setValue("viberWhatsapp", "", { shouldDirty: true, shouldValidate: true });
                }
              }}
            />
          ))}
        </div>
        {values.contactMethod === "Viber / WhatsApp" && (
          <div className="mt-3 space-y-3 rounded-md border border-slate-200 bg-slate-50/70 p-3">
            <label className="flex cursor-pointer items-center gap-2.5 text-xs font-medium text-slate-700">
              <input
                type="checkbox"
                className="size-4 rounded border-slate-300 accent-blue-950"
                checked={values.hasDifferentViberWhatsapp}
                onChange={(event) => {
                  const checked = event.target.checked;
                  form.setValue("hasDifferentViberWhatsapp", checked, { shouldDirty: true, shouldValidate: true });
                  if (!checked) {
                    form.setValue("viberWhatsapp", "", { shouldDirty: true, shouldValidate: true });
                  }
                }}
              />
              <span>My Viber / WhatsApp number is different from my mobile number</span>
            </label>
            {values.hasDifferentViberWhatsapp && (
              <Field label="Viber / WhatsApp Number" required>
                <input
                  className={textInputClass}
                  type="tel"
                  {...form.register("viberWhatsapp")}
                  placeholder="Enter Viber or WhatsApp number"
                  required
                />
              </Field>
            )}
          </div>
        )}
      </fieldset>
      <Field label="Questions, concerns, or anything else we should know about?" className="mt-4 sm:col-span-2">
        <textarea
          className="min-h-24 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-normal outline-none placeholder:text-slate-400 focus:border-red-700 focus:ring-2 focus:ring-red-100"
          {...form.register("notes")}
          placeholder="Enter additional details"
        />
      </Field>
    </section>
  );
}
