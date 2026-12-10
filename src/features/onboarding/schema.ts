import { z } from "zod";
import { OTHER_LANGUAGE } from "./constants";

const required = (message: string) => z.string().trim().min(1, message);
const choice = (message: string) => z.string().min(1, message);
const someOf = (message: string) => z.array(z.string()).min(1, message);

/** "acme.com" → "https://acme.com"; blank → undefined. */
export function normalizeWebsite(raw: string | undefined) {
  const value = raw?.trim() ?? "";
  if (!value || /^https?:\/\/$/i.test(value)) return undefined;
  return /^https?:\/\//i.test(value) ? value : `https://${value}`;
}

/** Mirrors the API's `@IsUrl()`: http(s), a dotted host name, no spaces. */
export function isValidWebsite(url: string) {
  if (/\s/.test(url)) return false;
  try {
    const parsed = new URL(url);
    return (
      (parsed.protocol === "https:" || parsed.protocol === "http:") &&
      /^[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/i.test(parsed.hostname)
    );
  } catch {
    return false;
  }
}

export const applicationSchema = z
  .object({
    fullName: required("Enter your full name."),
    businessName: required("Enter your business name."),
    businessEmail: required("Enter your business email.").pipe(
      z.email("Enter a valid email address."),
    ),
    businessPhoneNumber: required("Enter your phone number.").regex(
      /^[+()\-.\s\d]{7,20}$/,
      "Enter a valid phone number.",
    ),
    preferredLanguage: choice("Choose a preferred language."),
    preferredLanguageOther: z.string().trim(),
    industry: choice("Select your industry."),
    entityType: choice("Select your entity type."),
    yearsInBusiness: choice("Select how long you have been in business."),
    numberOfEmployees: choice("Select your number of employees."),
    businessLocation: required("Enter your business location."),
    website: z.string().trim(),
    supportType: choice("Select the type of support you need."),
    annualSales: required("Enter your annual sales."),
    engagementTypes: someOf("Choose at least one engagement type."),
    onsiteOrVirtual: choice("Choose onsite or virtual."),
    whereDoYouStandToday: someOf("Choose where things stand today."),
    currentSystem: choice("Select your current system."),
    monthlyTransactionVolume: choice("Select your monthly transaction volume."),
    servicesYouAreLookingFor: someOf("Choose at least one service."),
    interestedIn: z.array(z.string()),
    businessCoaching: required("Tell us about your coaching or planning needs."),
    monthlyBudgetRange: choice("Select your monthly budget range."),
    anythingElse: z.string().trim().max(2000, "Keep this under 2000 characters."),
  })
  .superRefine((values, context) => {
    if (
      values.preferredLanguage === OTHER_LANGUAGE &&
      !values.preferredLanguageOther
    )
      context.addIssue({
        code: "custom",
        path: ["preferredLanguageOther"],
        message: "Enter your preferred language.",
      });
    const website = normalizeWebsite(values.website);
    if (website && !isValidWebsite(website))
      context.addIssue({
        code: "custom",
        path: ["website"],
        message: "Enter a valid website, e.g. https://example.com.",
      });
  });

export type ApplicationValues = z.input<typeof applicationSchema>;
export type ApplicationField = keyof ApplicationValues;

/** Visual order of the form, used to scroll to the first invalid field. */
export const FIELD_ORDER: ApplicationField[] = [
  "fullName",
  "businessName",
  "businessEmail",
  "businessPhoneNumber",
  "preferredLanguage",
  "preferredLanguageOther",
  "industry",
  "entityType",
  "yearsInBusiness",
  "numberOfEmployees",
  "businessLocation",
  "website",
  "supportType",
  "annualSales",
  "engagementTypes",
  "onsiteOrVirtual",
  "whereDoYouStandToday",
  "currentSystem",
  "monthlyTransactionVolume",
  "servicesYouAreLookingFor",
  "interestedIn",
  "businessCoaching",
  "monthlyBudgetRange",
  "anythingElse",
];

export const emptyApplication: ApplicationValues = {
  fullName: "",
  businessName: "",
  businessEmail: "",
  businessPhoneNumber: "",
  preferredLanguage: "",
  preferredLanguageOther: "",
  industry: "",
  entityType: "",
  yearsInBusiness: "",
  numberOfEmployees: "",
  businessLocation: "",
  website: "",
  supportType: "",
  annualSales: "",
  engagementTypes: [],
  onsiteOrVirtual: "",
  whereDoYouStandToday: [],
  currentSystem: "",
  monthlyTransactionVolume: "",
  servicesYouAreLookingFor: [],
  interestedIn: [],
  businessCoaching: "",
  monthlyBudgetRange: "",
  anythingElse: "",
};

/** Body of `POST /businesswoner` (CreateBusinesswonerDto, whitelisted). */
export type ApplicationPayload = {
  fullName: string;
  businessName: string;
  businessEmail: string;
  businessPhoneNumber: string;
  preferredLanguage: string;
  industry: string;
  entityType: string;
  yearsInBusiness: number;
  numberOfEmployees: number;
  businessLocation: string;
  website?: string;
  supportType: string;
  engagementTypes: string[];
  annualSales: string;
  onsiteOrVirtual: string;
  whereDoYouStandToday: string[];
  currentSystem: string;
  monthlyTransactionVolume: string;
  servicesYouAreLookingFor: string[];
  interestedIn?: string[];
  businessCoaching: string;
  monthlyBudgetRange: string;
  anythingElse?: string;
};

/** Maps validated form values to the exact DTO shape the API accepts. */
export function toApplicationPayload(
  values: ApplicationValues,
): ApplicationPayload {
  const text = (value: string) => value.trim();
  const website = normalizeWebsite(values.website);
  const anythingElse = text(values.anythingElse);
  const payload: ApplicationPayload = {
    fullName: text(values.fullName),
    businessName: text(values.businessName),
    businessEmail: text(values.businessEmail),
    businessPhoneNumber: text(values.businessPhoneNumber),
    preferredLanguage:
      values.preferredLanguage === OTHER_LANGUAGE
        ? text(values.preferredLanguageOther)
        : values.preferredLanguage,
    industry: values.industry,
    entityType: values.entityType,
    yearsInBusiness: Number(values.yearsInBusiness),
    numberOfEmployees: Number(values.numberOfEmployees),
    businessLocation: text(values.businessLocation),
    supportType: values.supportType,
    engagementTypes: [...values.engagementTypes],
    annualSales: text(values.annualSales),
    onsiteOrVirtual: values.onsiteOrVirtual,
    whereDoYouStandToday: [...values.whereDoYouStandToday],
    currentSystem: values.currentSystem,
    monthlyTransactionVolume: values.monthlyTransactionVolume,
    servicesYouAreLookingFor: [...values.servicesYouAreLookingFor],
    businessCoaching: text(values.businessCoaching),
    monthlyBudgetRange: values.monthlyBudgetRange,
  };
  if (website) payload.website = website;
  if (values.interestedIn.length) payload.interestedIn = [...values.interestedIn];
  if (anythingElse) payload.anythingElse = anythingElse;
  return payload;
}
