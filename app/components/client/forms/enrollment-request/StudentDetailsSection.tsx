import { Controller } from "react-hook-form";
import type { EnrollmentFormValues } from "@/lib/enrollment-request/schema";
import { Field, SectionHeading, SelectControl, selectClass, textInputClass, RadioCard } from "./FormPrimitives";
import type { EnrollmentForm, LocationState, SetLocationState } from "./types";

export function StudentDetailsSection({
  form,
  values,
  location,
  cityLocationReady,
  useManualCity,
  setLocation,
  clearCitySelection,
  update,
}: {
  form: EnrollmentForm;
  values: EnrollmentFormValues;
  location: LocationState;
  cityLocationReady: boolean;
  useManualCity: boolean;
  setLocation: SetLocationState;
  clearCitySelection: () => void;
  update: (field: keyof EnrollmentFormValues, value: string) => void;
}) {
  const { control, register, setValue } = form;
  const { countries, mode: locationMode, error: locationError } = location;
  const provinceOptions = location.provinces;
  const { provinceLoading, provinceError, cityOptions, cityLoading, cityError } = location;
  const facebookError = form.formState.errors.facebook?.message;

  return (
    <section aria-labelledby="student-details">
      <SectionHeading id="student-details" title="Student Details" description="Required for official enrollment records and your Class GC invitation." />
      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Full Name" required>
          <input className={textInputClass} {...register("fullName")} placeholder="Enter full name" required />
        </Field>
        <Field label="Email Address" required>
          <input className={textInputClass} type="email" {...register("email")} placeholder="Enter email address" required />
        </Field>
        <Field label="Mobile Number" required>
          <input className={textInputClass} type="tel" {...register("mobile")} placeholder="Enter mobile number" required />
        </Field>
        {locationError && (
          <p className="sm:col-span-2 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-[11px] text-amber-900" role="alert">
            {locationError} Enter your location manually below.
          </p>
        )}
        {locationMode === "manual" ? (
          <>
            <Field label="Country" required>
              <input className={textInputClass} {...register("country")} placeholder="Enter country" required />
            </Field>
            <Field label="State / Province / Region" required>
              <input className={textInputClass} {...register("province")} placeholder="Enter state, province, or region" required />
            </Field>
            <Field label="City / Municipality" required>
              <input className={textInputClass} {...register("cityMunicipality")} placeholder="Enter city or municipality" required />
            </Field>
          </>
        ) : (
          <>
            <Field label="Country" required>
              <Controller
                name="country"
                control={control}
                render={({ field }) => (
                  <SelectControl
                    className={selectClass}
                    name={field.name}
                    ref={field.ref}
                    value={countries.find((country) => country.countryName === field.value)?.countryCode || ""}
                    onBlur={field.onBlur}
                    onChange={(event) => {
                      const country = countries.find((item) => item.countryCode === event.target.value);
                      field.onChange(country?.countryName || "");
                      setValue("province", "", { shouldDirty: true, shouldValidate: true });
                      clearCitySelection();
                      setLocation((current) => ({
                        ...current,
                        provinces: [],
                        provinceLoading: Boolean(country?.countryName),
                        provinceError: "",
                        provincesLoadedFor: "",
                        cityOptions: [],
                        cityLoading: false,
                        cityError: "",
                      }));
                    }}
                    disabled={locationMode === "loading"}
                    required
                  >
                    <option value="">{locationMode === "loading" ? "Loading countries..." : "Select a country"}</option>
                    {countries.map((country) => (
                      <option key={country.countryCode} value={country.countryCode}>{country.countryName}</option>
                    ))}
                  </SelectControl>
                )}
              />
            </Field>
            {provinceError && (
              <p className="sm:col-span-2 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-[11px] text-amber-900" role="alert">
                {provinceError} Enter the state or province manually.
              </p>
            )}
            <Field label="State / Province / Region" required>
              {provinceLoading ? (
                <SelectControl className={selectClass} disabled>
                  <option value="">Loading states or provinces...</option>
                </SelectControl>
              ) : provinceOptions.length > 0 && !provinceError ? (
                <Controller
                  name="province"
                  control={control}
                  render={({ field }) => (
                    <SelectControl
                      className={selectClass}
                      {...field}
                      required
                      onChange={(event) => {
                        field.onChange(event);
                        clearCitySelection();
                      }}
                    >
                      <option value="">Select a state or province</option>
                      {provinceOptions.map((province) => (
                        <option key={province.id} value={province.name}>{province.name}</option>
                      ))}
                    </SelectControl>
                  )}
                />
              ) : (
                <Controller
                  name="province"
                  control={control}
                  render={({ field }) => (
                    <input
                      className={textInputClass}
                      {...field}
                      placeholder={values.country ? "Enter state, province, or region" : "Select a country first"}
                      disabled={!values.country}
                      required
                      onChange={(event) => {
                        field.onChange(event);
                        clearCitySelection();
                      }}
                    />
                  )}
                />
              )}
            </Field>
            <Field label="City / Municipality" required>
              {useManualCity ? (
                <>
                  {cityError && <p className="text-[11px] text-amber-800" role="alert">{cityError}</p>}
                  <input
                    className={textInputClass}
                    {...register("cityMunicipality")}
                    placeholder="Enter city or municipality"
                    required
                  />
                </>
              ) : (
                <Controller
                  name="cityMunicipality"
                  control={control}
                  render={({ field }) => (
                    <SelectControl
                      className={selectClass}
                      {...field}
                      disabled={!cityLocationReady || cityLoading || cityOptions.length === 0}
                      required
                    >
                      <option value="">
                        {!values.country
                          ? "Select a country first"
                          : provinceLoading
                            ? "Loading states or provinces..."
                            : provinceOptions.length > 0 && !values.province
                              ? "Select a state or province first"
                              : cityLoading
                                ? "Loading cities..."
                                : "Select a city or municipality"}
                      </option>
                      {cityOptions.map((city) => (
                        <option key={city.id} value={city.name}>{city.name}</option>
                      ))}
                    </SelectControl>
                  )}
                />
              )}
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
            {...register("facebook")}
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
            <input className={textInputClass} {...register("school")} placeholder="Enter school" required />
          </Field>
        )}
        {values.currentStatus === "working" && (
          <Field label="Occupation" required>
            <input className={textInputClass} {...register("occupation")} placeholder="Enter occupation" required />
          </Field>
        )}
        {values.currentStatus === "others" && (
          <Field label="Please describe your current situation" required>
            <input className={textInputClass} {...register("otherStatusDetails")} placeholder="Enter details" required />
          </Field>
        )}
      </div>
    </section>
  );
}
