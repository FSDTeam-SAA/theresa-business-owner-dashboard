"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Controller,
  useForm,
  useWatch,
  type FieldErrors,
} from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { getErrorMessage } from "@/lib/http";
import {
  BUDGET_OPTIONS,
  CURRENT_SYSTEM_OPTIONS,
  EMPLOYEE_OPTIONS,
  ENGAGEMENT_TYPE_OPTIONS,
  ENTITY_TYPE_OPTIONS,
  INDUSTRY_OPTIONS,
  INTERESTED_IN_OPTIONS,
  LANGUAGE_OPTIONS,
  ONSITE_OPTIONS,
  OTHER_LANGUAGE,
  SERVICE_OPTIONS,
  STANDING_OPTIONS,
  SUPPORT_TYPE_OPTIONS,
  TRANSACTION_VOLUME_OPTIONS,
  YEARS_IN_BUSINESS_OPTIONS,
} from "../constants";
import {
  applicationSchema,
  FIELD_ORDER,
  toApplicationPayload,
  type ApplicationValues,
} from "../schema";
import { useSubmitApplication } from "../api";
import {
  ChoiceGroup,
  fieldId,
  SelectField,
  TextAreaField,
  TextField,
} from "./application-fields";

function SectionBar({ id, title }: { id: string; title: string }) {
  return (
    <div className="flex w-full items-center rounded-[8px] bg-[#b3c7c6] px-5 py-4">
      <h2
        id={id}
        className="font-onest text-[20px] leading-[1.2] font-semibold text-[#1e1e1e] sm:text-[24px]"
      >
        {title}
      </h2>
    </div>
  );
}

const twoColumns = "grid gap-x-[41px] gap-y-4 md:grid-cols-2";

/** Scrolls the first invalid field (in visual order) into view and focuses it. */
function revealFirstError(errors: FieldErrors<ApplicationValues>) {
  const first = FIELD_ORDER.find((name) => errors[name]);
  if (!first) return;
  const element = document.getElementById(fieldId(first));
  if (!element) return;
  element.scrollIntoView({ behavior: "smooth", block: "center" });
  const focusable = element.matches("input, textarea, button")
    ? element
    : element.querySelector<HTMLElement>("input, textarea, button");
  focusable?.focus({ preventScroll: true });
}

export function ApplicationForm({
  defaults,
  onSubmitted,
}: {
  defaults: Partial<ApplicationValues>;
  onSubmitted: () => void;
}) {
  const router = useRouter();
  const submit = useSubmitApplication();
  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<ApplicationValues>({
    resolver: zodResolver(applicationSchema),
    shouldFocusError: false,
    defaultValues: defaults,
  });
  const language = useWatch({ control, name: "preferredLanguage" });
  const busy = submit.isPending || submit.isSuccess;

  const onValid = (values: ApplicationValues) => {
    submit.mutate(toApplicationPayload(values), {
      onSuccess: () => {
        onSubmitted();
        toast.success("Application submitted — we'll review it shortly");
        router.push("/dashboard");
      },
      onError: (error) => {
        toast.error(
          getErrorMessage(error, "We couldn't submit your application."),
        );
      },
    });
  };

  return (
    <form
      noValidate
      aria-labelledby="apply-title"
      onSubmit={handleSubmit(onValid, revealFirstError)}
      className="flex w-full flex-col"
    >
      <div className="flex min-h-[127px] flex-col justify-center gap-2 rounded-t-[8px] bg-brand-900 py-4 pr-6 pl-5 sm:pl-8">
        <h1
          id="apply-title"
          className="font-onest text-[26px] leading-[1.2] font-medium text-white sm:text-[32px]"
        >
          Business Owner Application
        </h1>
        <p className="font-onest text-[14px] leading-[1.2] text-white">
          This takes about 4 minutes. Fields marked * are required.
        </p>
      </div>

      <div className="flex flex-col gap-12 rounded-b-[8px] bg-white p-5 drop-shadow-[4px_4px_6px_rgba(0,0,0,0.12)] sm:p-8 lg:gap-[76px]">
        <div className="flex flex-col gap-10">
          {/* Contact */}
          <div className="flex flex-col gap-4">
            <div className={twoColumns}>
              <TextField
                label="Full name"
                required
                autoComplete="name"
                placeholder="Savannah Nguyen"
                error={errors.fullName?.message}
                {...register("fullName")}
              />
              <TextField
                label="Business Name"
                required
                autoComplete="organization"
                placeholder="Your business name"
                error={errors.businessName?.message}
                {...register("businessName")}
              />
            </div>
            <div className="flex flex-col gap-6">
              <div className={twoColumns}>
                <TextField
                  label="Email Address"
                  required
                  type="email"
                  autoComplete="email"
                  placeholder="jessica.hanson@example.com"
                  error={errors.businessEmail?.message}
                  {...register("businessEmail")}
                />
                <TextField
                  label="Phone Number"
                  required
                  type="tel"
                  autoComplete="tel"
                  placeholder="(406) 555-0120"
                  error={errors.businessPhoneNumber?.message}
                  {...register("businessPhoneNumber")}
                />
              </div>
              <Controller
                control={control}
                name="preferredLanguage"
                render={({ field }) => (
                  <ChoiceGroup
                    name="preferredLanguage"
                    legend="Preferred language for matching & communication"
                    required
                    options={LANGUAGE_OPTIONS}
                    value={field.value}
                    onChange={field.onChange}
                    error={errors.preferredLanguage?.message}
                  >
                    {language === OTHER_LANGUAGE ? (
                      <TextField
                        label="Which language?"
                        required
                        placeholder="e.g. French"
                        className="mt-2 max-w-[690px]"
                        error={errors.preferredLanguageOther?.message}
                        {...register("preferredLanguageOther")}
                      />
                    ) : null}
                  </ChoiceGroup>
                )}
              />
            </div>
          </div>

          {/* About the business */}
          <section aria-labelledby="apply-about" className="flex flex-col gap-4">
            <SectionBar id="apply-about" title="About the business" />
            <div className={twoColumns}>
              <Controller
                control={control}
                name="industry"
                render={({ field }) => (
                  <SelectField
                    name="industry"
                    label="Industry"
                    options={INDUSTRY_OPTIONS}
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    error={errors.industry?.message}
                  />
                )}
              />
              <Controller
                control={control}
                name="entityType"
                render={({ field }) => (
                  <SelectField
                    name="entityType"
                    label="Entity type"
                    options={ENTITY_TYPE_OPTIONS}
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    error={errors.entityType?.message}
                  />
                )}
              />
              <Controller
                control={control}
                name="yearsInBusiness"
                render={({ field }) => (
                  <SelectField
                    name="yearsInBusiness"
                    label="Years in business"
                    options={YEARS_IN_BUSINESS_OPTIONS}
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    error={errors.yearsInBusiness?.message}
                  />
                )}
              />
              <Controller
                control={control}
                name="numberOfEmployees"
                render={({ field }) => (
                  <SelectField
                    name="numberOfEmployees"
                    label="Number of employees"
                    options={EMPLOYEE_OPTIONS}
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    error={errors.numberOfEmployees?.message}
                  />
                )}
              />
            </div>
            <div className="flex flex-col gap-6">
              <div className={twoColumns}>
                <TextField
                  label="Business location (City, State/Province)"
                  required
                  autoComplete="address-level2"
                  placeholder="New York"
                  error={errors.businessLocation?.message}
                  {...register("businessLocation")}
                />
                <TextField
                  label="Website (if applicable)"
                  type="url"
                  inputMode="url"
                  autoComplete="url"
                  placeholder="https://"
                  error={errors.website?.message}
                  {...register("website")}
                />
                <Controller
                  control={control}
                  name="supportType"
                  render={({ field }) => (
                    <SelectField
                      name="supportType"
                      label="Support type"
                      placeholder="full time / part time"
                      options={SUPPORT_TYPE_OPTIONS}
                      value={field.value}
                      onChange={field.onChange}
                      onBlur={field.onBlur}
                      error={errors.supportType?.message}
                    />
                  )}
                />
                <TextField
                  label="Annual sales"
                  required
                  placeholder="$45000"
                  error={errors.annualSales?.message}
                  {...register("annualSales")}
                />
              </div>
              <Controller
                control={control}
                name="engagementTypes"
                render={({ field }) => (
                  <ChoiceGroup
                    multiple
                    name="engagementTypes"
                    legend="Engagement Types"
                    required
                    options={ENGAGEMENT_TYPE_OPTIONS}
                    value={field.value}
                    onChange={field.onChange}
                    error={errors.engagementTypes?.message}
                  />
                )}
              />
              <Controller
                control={control}
                name="onsiteOrVirtual"
                render={({ field }) => (
                  <ChoiceGroup
                    name="onsiteOrVirtual"
                    legend="Onsite or virtual? most of our bookkeepers work virtually and deliver the same excellent, hands-on service"
                    required
                    options={ONSITE_OPTIONS}
                    value={field.value}
                    onChange={field.onChange}
                    error={errors.onsiteOrVirtual?.message}
                  />
                )}
              />
            </div>
          </section>

          {/* Current bookkeeping situation */}
          <section
            aria-labelledby="apply-situation"
            className="flex flex-col gap-4"
          >
            <SectionBar
              id="apply-situation"
              title="Current bookkeeping situation"
            />
            <div className="flex flex-col gap-6">
              <Controller
                control={control}
                name="whereDoYouStandToday"
                render={({ field }) => (
                  <ChoiceGroup
                    multiple
                    name="whereDoYouStandToday"
                    legend="Where do things stand today?"
                    required
                    options={STANDING_OPTIONS}
                    value={field.value}
                    onChange={field.onChange}
                    error={errors.whereDoYouStandToday?.message}
                  />
                )}
              />
              <Controller
                control={control}
                name="currentSystem"
                render={({ field }) => (
                  <SelectField
                    name="currentSystem"
                    label="What system are you currently using? or let us know if setup is needed"
                    options={CURRENT_SYSTEM_OPTIONS}
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    error={errors.currentSystem?.message}
                  />
                )}
              />
            </div>
            <Controller
              control={control}
              name="monthlyTransactionVolume"
              render={({ field }) => (
                <SelectField
                  name="monthlyTransactionVolume"
                  label="Monthly transaction volume"
                  options={TRANSACTION_VOLUME_OPTIONS}
                  value={field.value}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  error={errors.monthlyTransactionVolume?.message}
                />
              )}
            />
          </section>

          {/* What you need */}
          <section aria-labelledby="apply-needs" className="flex flex-col gap-4">
            <SectionBar id="apply-needs" title="What you need" />
            <div className="flex flex-col gap-6">
              <Controller
                control={control}
                name="servicesYouAreLookingFor"
                render={({ field }) => (
                  <ChoiceGroup
                    multiple
                    columns={2}
                    name="servicesYouAreLookingFor"
                    legend="Services you're looking for (select all that apply)"
                    required
                    options={SERVICE_OPTIONS}
                    value={field.value}
                    onChange={field.onChange}
                    error={errors.servicesYouAreLookingFor?.message}
                  />
                )}
              />
              <Controller
                control={control}
                name="interestedIn"
                render={({ field }) => (
                  <ChoiceGroup
                    multiple
                    name="interestedIn"
                    legend="Also interested in (optional)"
                    options={INTERESTED_IN_OPTIONS}
                    value={field.value}
                    onChange={field.onChange}
                    error={errors.interestedIn?.message}
                  />
                )}
              />
              <TextField
                label="Business Coaching/Planning"
                required
                placeholder="What coaching or planning support would help?"
                error={errors.businessCoaching?.message}
                {...register("businessCoaching")}
              />
            </div>
            <Controller
              control={control}
              name="monthlyBudgetRange"
              render={({ field }) => (
                <SelectField
                  name="monthlyBudgetRange"
                  label="Monthly budget range"
                  options={BUDGET_OPTIONS}
                  value={field.value}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  error={errors.monthlyBudgetRange?.message}
                />
              )}
            />
            <TextAreaField
              label="Anything else we should know?"
              placeholder="Specific pain points, past bookkeeper issues, deadlines, etc."
              maxLength={2000}
              error={errors.anythingElse?.message}
              {...register("anythingElse")}
            />
          </section>
        </div>

        <p className="font-onest text-[16px] leading-[1.5] text-ink-400">
          By submitting, you agree that The Bookkeepers Marketplace may share
          this information with a prospective matched bookkeeper for the purpose
          of introduction. We don&apos;t sell your data or use it for anything
          else.
        </p>

        <div className="flex flex-wrap gap-2">
          <Link
            href="/dashboard"
            className="flex h-[42px] w-full items-center justify-center rounded-[8px] bg-[#e2e2e2] px-4 font-onest text-[16px] leading-[1.5] font-semibold text-[#091718] hover:bg-[#d6d6d6] focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:outline-none sm:w-[176px]"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={busy}
            aria-busy={submit.isPending || undefined}
            className="flex h-[42px] w-full cursor-pointer items-center justify-center rounded-[8px] bg-brand-900 px-4 font-onest text-[16px] leading-[1.5] font-semibold whitespace-nowrap text-mist hover:bg-brand-800 focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-70 sm:w-[176px]"
          >
            {submit.isPending ? "Submitting…" : "Submit Application"}
          </button>
        </div>
      </div>
    </form>
  );
}
