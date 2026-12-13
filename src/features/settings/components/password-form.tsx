"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff } from "lucide-react";
import { signOut } from "next-auth/react";
import { useState } from "react";
import { useForm, type UseFormRegisterReturn } from "react-hook-form";
import { toast } from "sonner";
import { getErrorMessage } from "@/lib/http";
import { cn } from "@/lib/utils";
import { useChangePassword } from "../api";
import { passwordSchema, type PasswordFormValues } from "../schema";
import { describe, Field, inputClass, primaryButton } from "./fields";
import { sectionCard } from "./profile-view";

function PasswordInput({
  id,
  label,
  error,
  hint,
  autoComplete,
  registration,
}: {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  autoComplete: string;
  registration: UseFormRegisterReturn;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <Field id={id} label={label} error={error} hint={hint}>
      <div className="relative">
        <input
          {...describe(id, error, Boolean(hint))}
          {...registration}
          type={visible ? "text" : "password"}
          autoComplete={autoComplete}
          className={cn(inputClass, "pr-12")}
        />
        <button
          type="button"
          onClick={() => setVisible((value) => !value)}
          aria-label={visible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
          aria-pressed={visible}
          className="absolute top-1/2 right-3 flex size-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-muted-text hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-brand-400"
        >
          {visible ? (
            <EyeOff className="size-5" aria-hidden="true" />
          ) : (
            <Eye className="size-5" aria-hidden="true" />
          )}
        </button>
      </div>
    </Field>
  );
}

export function PasswordForm() {
  const changePassword = useChangePassword();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<PasswordFormValues>({
    resolver: zodResolver(passwordSchema),
    defaultValues: { oldPassword: "", newPassword: "", confirmPassword: "" },
  });

  const onSubmit = handleSubmit(async ({ oldPassword, newPassword }) => {
    try {
      await changePassword.mutateAsync({ oldPassword, newPassword });
    } catch (error) {
      toast.error(getErrorMessage(error, "Could not change your password."));
      return;
    }
    // The API bumps tokenVersion, so every existing session is now invalid.
    toast.success("Password changed. Please log in again.");
    await signOut({ callbackUrl: "/login" });
  });

  const busy = changePassword.isPending || changePassword.isSuccess;

  return (
    <section aria-labelledby="password-heading" className={sectionCard}>
      <div className="flex flex-col gap-2">
        <h2
          id="password-heading"
          className="font-onest text-[20px] leading-[1.2] font-medium text-ink sm:text-[24px]"
        >
          Change Password
        </h2>
        <p className="font-onest text-[14px] leading-[1.4] font-light text-muted-text">
          After you change your password you will be signed out of every device.
        </p>
      </div>
      <form method="post" noValidate onSubmit={onSubmit} className="flex w-full flex-col gap-6">
        <fieldset disabled={busy} className="flex w-full max-w-[720px] min-w-0 flex-col gap-4">
          <legend className="sr-only">Password</legend>
          <PasswordInput
            id="oldPassword"
            label="Current password"
            autoComplete="current-password"
            error={errors.oldPassword?.message}
            registration={register("oldPassword")}
          />
          <PasswordInput
            id="newPassword"
            label="New password"
            autoComplete="new-password"
            hint="At least 6 characters."
            error={errors.newPassword?.message}
            registration={register("newPassword")}
          />
          <PasswordInput
            id="confirmPassword"
            label="Confirm new password"
            autoComplete="new-password"
            error={errors.confirmPassword?.message}
            registration={register("confirmPassword")}
          />
        </fieldset>
        <button type="submit" disabled={busy} className={primaryButton}>
          {busy ? "Updating…" : "Update Password"}
        </button>
      </form>
    </section>
  );
}
