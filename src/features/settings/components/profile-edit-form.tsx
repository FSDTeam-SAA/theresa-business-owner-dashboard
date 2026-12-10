"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { getErrorMessage } from "@/lib/http";
import { cn } from "@/lib/utils";
import type { BusinessProfile } from "@/types/domain";
import { useSaveProfile } from "../api";
import { profileSchema } from "../schema";
import {
  buildProfilePatch,
  DESCRIPTION_MAX_LENGTH,
  isEmptyPatch,
  profileToFormValues,
  validateLogoFile,
  type ProfileFormValues,
} from "../utils";
import {
  describe,
  Field,
  inputClass,
  outlineButton,
  primaryButton,
  strongInputClass,
} from "./fields";
import { ProfileBanner, useFilePreview } from "./profile-banner";

export function ProfileEditForm({
  profile,
  logo,
  onDone,
}: {
  profile: BusinessProfile;
  logo?: string | null;
  onDone: () => void;
}) {
  const save = useSaveProfile();
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoError, setLogoError] = useState<string | null>(null);
  const previewUrl = useFilePreview(logoFile);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: profileToFormValues(profile),
  });

  function pickLogo(file: File) {
    const problem = validateLogoFile(file);
    setLogoError(problem);
    if (problem) {
      toast.error(problem);
      return;
    }
    setLogoFile(file);
  }

  const onSubmit = handleSubmit(async (values) => {
    const patch = buildProfilePatch(profile, values);
    if (isEmptyPatch(patch) && !logoFile) {
      toast.info("No changes to save.");
      onDone();
      return;
    }
    try {
      await save.mutateAsync({ patch, logo: logoFile });
      toast.success("Profile updated.");
      onDone();
    } catch (error) {
      toast.error(getErrorMessage(error, "Could not save your profile."));
    }
  });

  const saving = save.isPending;

  return (
    <form
      noValidate
      onSubmit={onSubmit}
      aria-label="Edit business profile"
      className="flex w-full flex-col gap-6"
    >
      <div className="flex w-full flex-col items-center gap-4">
        <ProfileBanner
          name={profile.businessName}
          src={logo}
          previewUrl={previewUrl}
          onPick={pickLogo}
          pickError={logoError}
          disabled={saving}
        />
        <fieldset
          disabled={saving}
          className="flex w-full max-w-[1158px] min-w-0 flex-col gap-4"
        >
          <legend className="sr-only">Business</legend>
          <Field
            id="businessName"
            label="Enter Business Name"
            gap="gap-2"
            error={errors.businessName?.message}
          >
            <input
              {...describe("businessName", errors.businessName?.message)}
              {...register("businessName")}
              autoComplete="organization"
              className={cn(strongInputClass, "h-[54px]")}
            />
          </Field>
          <Field
            id="industry"
            label="Business Field"
            gap="gap-2"
            error={errors.industry?.message}
          >
            <input
              {...describe("industry", errors.industry?.message)}
              {...register("industry")}
              className={cn(strongInputClass, "h-[54px]")}
            />
          </Field>
          <Field
            id="anythingElse"
            label="Business description"
            gap="gap-2"
            error={errors.anythingElse?.message}
          >
            <textarea
              {...describe("anythingElse", errors.anythingElse?.message)}
              {...register("anythingElse")}
              maxLength={DESCRIPTION_MAX_LENGTH}
              placeholder="Tell bookkeepers what your business does."
              className={cn(strongInputClass, "h-[139px] resize-y")}
            />
          </Field>
        </fieldset>
      </div>

      <fieldset
        disabled={saving}
        className="w-full min-w-0 rounded-[12px] bg-white p-4 sm:p-5"
      >
        <legend className="float-left mb-5 w-full font-onest text-[20px] leading-[1.2] font-medium text-ink sm:text-[24px]">
          Detail Information
        </legend>
        <div className="clear-left grid w-full grid-cols-1 gap-4 sm:grid-cols-2">
          <Field
            id="numberOfEmployees"
            label="Company Size"
            error={errors.numberOfEmployees?.message}
            hint="Number of employees"
          >
            <input
              {...describe(
                "numberOfEmployees",
                errors.numberOfEmployees?.message,
                true,
              )}
              {...register("numberOfEmployees")}
              type="number"
              inputMode="numeric"
              min={0}
              step={1}
              placeholder="e.g. 50"
              className={inputClass}
            />
          </Field>
          <Field id="businessEmail" label="Email" error={errors.businessEmail?.message}>
            <input
              {...describe("businessEmail", errors.businessEmail?.message)}
              {...register("businessEmail")}
              type="email"
              autoComplete="email"
              placeholder="hello@yourbusiness.com"
              className={inputClass}
            />
          </Field>
          <Field
            id="businessLocation"
            label="Location"
            error={errors.businessLocation?.message}
          >
            <input
              {...describe("businessLocation", errors.businessLocation?.message)}
              {...register("businessLocation")}
              autoComplete="address-level2"
              placeholder="City, Country"
              className={inputClass}
            />
          </Field>
          <Field
            id="businessPhoneNumber"
            label="Phone"
            error={errors.businessPhoneNumber?.message}
          >
            <input
              {...describe("businessPhoneNumber", errors.businessPhoneNumber?.message)}
              {...register("businessPhoneNumber")}
              type="tel"
              autoComplete="tel"
              placeholder="+1 555 123 4567"
              className={inputClass}
            />
          </Field>
          <Field
            id="website"
            label="Website"
            className="sm:col-span-2"
            error={errors.website?.message}
            hint="Optional. https:// is added automatically."
          >
            <input
              {...describe("website", errors.website?.message, true)}
              {...register("website")}
              type="text"
              inputMode="url"
              autoComplete="url"
              placeholder="www.yourbusiness.com"
              className={inputClass}
            />
          </Field>
        </div>
      </fieldset>

      <div className="flex w-full flex-col gap-[13px] sm:flex-row sm:items-center">
        <button type="submit" disabled={saving} className={primaryButton}>
          {saving ? "Saving…" : "Save Changes"}
        </button>
        <button
          type="button"
          disabled={saving}
          onClick={onDone}
          className={outlineButton}
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
