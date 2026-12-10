import type { BusinessProfile } from "@/types/domain";

export const LOGO_MAX_BYTES = 5 * 1024 * 1024;
export const LOGO_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export const DESCRIPTION_MAX_LENGTH = 2000;

export type SettingsTab = "profile" | "password";

export function parseTab(value: string | null | undefined): SettingsTab {
  return value === "password" ? "password" : "profile";
}

/** Raw form state: every input is a string, including the employee count. */
export type ProfileFormValues = {
  businessName: string;
  industry: string;
  anythingElse: string;
  numberOfEmployees: string;
  businessEmail: string;
  businessLocation: string;
  businessPhoneNumber: string;
  website: string;
};

/**
 * Fields `PATCH /businesswoner/profile/me` accepts from this form. `website`
 * is `null` when cleared (the API's `@IsUrl` rejects an empty string, while
 * `@IsOptional` lets `null` through).
 */
export type ProfilePatch = Partial<{
  businessName: string;
  industry: string;
  anythingElse: string;
  numberOfEmployees: number;
  businessEmail: string;
  businessLocation: string;
  businessPhoneNumber: string;
  website: string | null;
}>;

export function profileToFormValues(
  profile?: BusinessProfile | null,
): ProfileFormValues {
  return {
    businessName: profile?.businessName ?? "",
    industry: profile?.industry ?? "",
    anythingElse: profile?.anythingElse ?? "",
    numberOfEmployees:
      typeof profile?.numberOfEmployees === "number"
        ? String(profile.numberOfEmployees)
        : "",
    businessEmail: profile?.businessEmail ?? "",
    businessLocation: profile?.businessLocation ?? "",
    businessPhoneNumber: profile?.businessPhoneNumber ?? "",
    website: profile?.website ?? "",
  };
}

/** "acme.com" → "https://acme.com"; keeps an explicit http(s) scheme. */
export function normalizeWebsite(value: string | null | undefined) {
  const trimmed = (value ?? "").trim();
  if (!trimmed) return "";
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

/** True for an empty value or an http(s) URL with a dotted host name. */
export function isValidWebsite(value: string | null | undefined) {
  const normalized = normalizeWebsite(value);
  if (!normalized) return true;
  try {
    const url = new URL(normalized);
    return (
      (url.protocol === "https:" || url.protocol === "http:") &&
      /^[^.\s]+(\.[^.\s]+)+$/.test(url.hostname) &&
      !url.username &&
      !url.password
    );
  } catch {
    return false;
  }
}

/** "https://www.acme.com/" → "www.acme.com" (Figma shows the bare host). */
export function displayWebsite(value?: string | null) {
  return (value ?? "")
    .trim()
    .replace(/^https?:\/\//i, "")
    .replace(/\/$/, "");
}

const TEXT_FIELDS = [
  "businessName",
  "industry",
  "anythingElse",
  "businessEmail",
  "businessLocation",
  "businessPhoneNumber",
] as const;

/**
 * Only the fields that differ from the saved profile, trimmed and typed for
 * the API (numbers as numbers, website normalised to https://).
 */
export function buildProfilePatch(
  profile: BusinessProfile | null | undefined,
  values: ProfileFormValues,
): ProfilePatch {
  const initial = profileToFormValues(profile);
  const patch: ProfilePatch = {};

  for (const field of TEXT_FIELDS) {
    const next = values[field].trim();
    if (next !== initial[field].trim()) patch[field] = next;
  }

  const employees = values.numberOfEmployees.trim();
  if (employees !== "" && Number(employees) !== profile?.numberOfEmployees) {
    const parsed = Number(employees);
    if (Number.isFinite(parsed)) patch.numberOfEmployees = Math.trunc(parsed);
  }

  const website = normalizeWebsite(values.website);
  if (website !== normalizeWebsite(initial.website)) {
    patch.website = website || null;
  }
  return patch;
}

export function isEmptyPatch(patch: ProfilePatch) {
  return Object.keys(patch).length === 0;
}

/** Client-side check before `PUT /user/profile` (jpg/png/webp, ≤ 5 MB). */
export function validateLogoFile(file: Pick<File, "type" | "size">) {
  if (!(LOGO_TYPES as readonly string[]).includes(file.type))
    return "Choose a JPG, PNG or WebP image.";
  if (file.size > LOGO_MAX_BYTES) return "The image must be 5 MB or smaller.";
  return null;
}

export function companySizeLabel(count?: number | null) {
  if (typeof count !== "number" || Number.isNaN(count)) return "—";
  return `${count}+ Employees`;
}
