import { z } from "zod";
import { DESCRIPTION_MAX_LENGTH, isValidWebsite } from "./utils";

const required = (label: string, max = 120) =>
  z
    .string()
    .trim()
    .min(1, `${label} is required.`)
    .max(max, `${label} must be ${max} characters or fewer.`);

export const profileSchema = z.object({
  businessName: required("Business name"),
  industry: required("Business field"),
  anythingElse: z
    .string()
    .trim()
    .max(
      DESCRIPTION_MAX_LENGTH,
      `Keep the description under ${DESCRIPTION_MAX_LENGTH} characters.`,
    ),
  numberOfEmployees: z
    .string()
    .trim()
    .min(1, "Company size is required.")
    .regex(/^\d{1,7}$/, "Enter the number of employees as a whole number."),
  businessEmail: z
    .string()
    .trim()
    .min(1, "Email is required.")
    .pipe(z.email("Enter a valid email address.")),
  businessLocation: required("Location"),
  businessPhoneNumber: z
    .string()
    .trim()
    .min(1, "Phone is required.")
    .max(30, "Phone must be 30 characters or fewer.")
    .regex(/^[+()\d\s.-]+$/, "Enter a valid phone number."),
  website: z
    .string()
    .trim()
    .max(200, "Website must be 200 characters or fewer.")
    .refine(isValidWebsite, "Enter a valid website, e.g. www.example.com."),
});

export const passwordSchema = z
  .object({
    oldPassword: z.string().min(1, "Enter your current password."),
    newPassword: z
      .string()
      .min(6, "New password must be at least 6 characters.")
      .max(128, "New password must be 128 characters or fewer."),
    confirmPassword: z.string().min(1, "Confirm your new password."),
  })
  .refine((values) => values.newPassword === values.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match.",
  })
  .refine((values) => values.newPassword !== values.oldPassword, {
    path: ["newPassword"],
    message: "New password must be different from the current one.",
  });

export type PasswordFormValues = z.infer<typeof passwordSchema>;
