"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { AuthHeading, FormNotice } from "./auth-fields";
import styles from "../auth.module.css";
import {
  errorMessage,
  readRecoveryState,
  readVerificationEmail,
  requestPasswordReset,
  resendAccountVerification,
  verifyAccountEmail,
  verifyResetCode,
  writeRecoveryState,
  writeVerificationEmail,
} from "../api/auth.api";

/**
 * - `recovery`: password-reset code (POST /auth/verify → resetToken).
 * - `signup`: registration email verification (POST /auth/verify-email).
 */
export type VerifyEmailMode = "recovery" | "signup";

const codeSchema = z.object({
  code: z.string().regex(/^\d{6}$/, "Enter the 6-digit verification code."),
});

export function VerifyEmailForm({
  mode = "recovery",
}: {
  mode?: VerifyEmailMode;
}) {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [remaining, setRemaining] = useState(59);
  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof codeSchema>>({
    resolver: zodResolver(codeSchema),
    defaultValues: { code: "" },
  });
  const code = useWatch({ control, name: "code" });

  function targetEmail() {
    const email =
      mode === "signup" ? readVerificationEmail() : readRecoveryState()?.email;
    if (!email)
      setMessage(
        mode === "signup"
          ? "Your verification session has expired. Log in to get a new code."
          : "Your reset session has expired. Request a new code from Forgot Password.",
      );
    return email;
  }

  async function submit({ code: otp }: z.infer<typeof codeSchema>) {
    setMessage("");
    const email = targetEmail();
    if (!email) return;
    try {
      if (mode === "signup") {
        await verifyAccountEmail(email, otp);
        writeVerificationEmail(null);
        // The login page signs in with credentials still held in memory.
        router.replace("/login?verified=1");
        return;
      }
      const { resetToken } = await verifyResetCode(email, otp);
      writeRecoveryState({ email, resetToken });
      router.push("/reset-password");
    } catch (error) {
      setMessage(errorMessage(error));
    }
  }

  async function resend() {
    setMessage("");
    const email = targetEmail();
    if (!email) return;
    try {
      if (mode === "signup") await resendAccountVerification(email);
      else await requestPasswordReset(email);
      setRemaining(59);
      setMessage("A new code has been sent to your email.");
    } catch (error) {
      setMessage(errorMessage(error));
    }
  }

  useEffect(() => {
    const timer = window.setInterval(
      () => setRemaining((seconds) => Math.max(0, seconds - 1)),
      1000,
    );
    return () => window.clearInterval(timer);
  }, []);

  return (
    <form method="post"
      className={styles.form}
      noValidate
      onSubmit={handleSubmit(submit)}
      aria-busy={isSubmitting}
    >
      <AuthHeading title="Verify Email">
        Enter OTP to verify your email address
      </AuthHeading>
      <div className={styles.otp}>
        <div className={styles.otpControl}>
          <label className={styles.srOnly} htmlFor="code">
            Verification code
          </label>
          <input
            id="code"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            className={styles.otpInput}
            aria-invalid={Boolean(errors.code)}
            aria-describedby={errors.code ? "code-error" : undefined}
            {...register("code")}
          />
          <div className={styles.otpSlots} aria-hidden="true">
            {Array.from({ length: 6 }, (_, index) => (
              <span key={index} data-filled={Boolean(code[index])}>
                {code[index] ?? ""}
              </span>
            ))}
          </div>
        </div>
        {errors.code && (
          <p id="code-error" className={styles.fieldError}>
            {errors.code.message}
          </p>
        )}
        <div className={styles.otpMeta}>
          <span className={styles.timer}>
            <Image src="/images/auth/clock.svg" width={24} height={24} alt="" />
            <span aria-label={`${remaining} seconds until you can resend`}>
              00:{String(remaining).padStart(2, "0")}
            </span>
          </span>
          <span>
            Didn’t get a code?{" "}
            <button
              type="button"
              className={styles.resend}
              disabled={remaining > 0}
              onClick={resend}
            >
              Resend
            </button>
          </span>
        </div>
      </div>
      <FormNotice message={message} />
      <Button type="submit" className={styles.submit} disabled={isSubmitting}>
        {isSubmitting ? "Verifying…" : "Verify"}
      </Button>
    </form>
  );
}
