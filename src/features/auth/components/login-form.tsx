"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { AuthField, AuthHeading, FormErrors, FormNotice } from "./auth-fields";
import styles from "../auth.module.css";
import { getDashboardUrl } from "@/lib/dashboard-url";
import {
  EMAIL_NOT_VERIFIED,
  holdCredentials,
  takeHeldCredentials,
  writeVerificationEmail,
} from "../api/auth.api";

const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address.").max(254),
  password: z.string().min(1, "Enter your password.").max(1024),
  remember: z.boolean(),
});
const rememberedEmailKey = "owner-remembered-email";

export function LoginForm({
  callbackUrl,
  verified = false,
}: {
  callbackUrl?: string;
  /** Set after email verification; signs in with credentials held in memory. */
  verified?: boolean;
}) {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting, submitCount },
  } = useForm<z.infer<typeof loginSchema>>({
    resolver: zodResolver(loginSchema),
    shouldFocusError: false,
    defaultValues: { email: "", password: "", remember: false },
  });

  useEffect(() => {
    try {
      const email = localStorage.getItem(rememberedEmailKey);
      if (email) {
        setValue("email", email);
        setValue("remember", true);
      }
    } catch {
      /* Login remains available when browser storage is blocked. */
    }
  }, [setValue]);

  const resumed = useRef(false);
  useEffect(() => {
    if (!verified || resumed.current) return;
    resumed.current = true;
    setMessage("Email verified. You can log in now.");
    const held = takeHeldCredentials();
    if (!held) return;
    setValue("email", held.email);
    setValue("password", held.password);
    // Finish the sign-in the user started before verifying. A role this app
    // doesn't serve (e.g. a business signing up here) continues in its own app.
    void submit({
      email: held.email,
      password: held.password,
      remember: false,
    }).then((accepted) => {
      const roleApp =
        accepted === false && held.role && getDashboardUrl(held.role);
      if (roleApp) window.location.assign(roleApp);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run once after verification
  }, [verified, setValue]);

  /** Resolves `false` when the credentials were not accepted. */
  async function submit(values: z.infer<typeof loginSchema>) {
    setMessage("");
    try {
      const result = await signIn("credentials", {
        email: values.email,
        password: values.password,
        redirect: false,
      });
      if (result?.error === EMAIL_NOT_VERIFIED) {
        // Verify first, then come back here and finish signing in.
        writeVerificationEmail(values.email);
        holdCredentials(values.email, values.password);
        router.push("/verify-email?mode=signup");
        return;
      }
      if (!result?.ok || result.error) {
        setMessage(
          "Unable to log in. Check your email and password and try again.",
        );
        return false;
      }
      try {
        if (values.remember)
          localStorage.setItem(rememberedEmailKey, values.email);
        else localStorage.removeItem(rememberedEmailKey);
      } catch {
        /* Storage preferences must not block a successful login. */
      }

      let destination = "/dashboard";
      if (callbackUrl) {
        try {
          const url = new URL(callbackUrl, window.location.origin);
          if (
            url.origin === window.location.origin &&
            !url.pathname.startsWith("//") &&
            !url.username &&
            !url.password
          )
            destination = `${url.pathname}${url.search}${url.hash}`;
        } catch {
          /* Ignore malformed callback URLs. */
        }
      }
      router.replace(destination);
      router.refresh();
    } catch {
      setMessage("Unable to connect. Please try again.");
    }
  }

  return (
    <>
      <FormErrors errors={errors} submitCount={submitCount} />
      <form method="post"
        className={`${styles.form} ${styles.loginForm}`}
        noValidate
        onSubmit={handleSubmit(submit)}
        aria-busy={isSubmitting}
      >
        <AuthHeading title="Welcome Back">
          Access your account to manage applications, training, and professional
          opportunities.
        </AuthHeading>
        <div className={styles.loginFields}>
          <div className={styles.fields}>
            <AuthField
              id="email"
              label="Email Address"
              type="email"
              autoComplete="email"
              placeholder="hello@example.com"
              error={errors.email?.message}
              {...register("email")}
            />
            <AuthField
              id="password"
              label="Password"
              type="password"
              autoComplete="current-password"
              placeholder="********"
              error={errors.password?.message}
              {...register("password")}
            />
          </div>
          <div className={styles.loginOptions}>
            <label className={styles.remember}>
              <input type="checkbox" {...register("remember")} />
              Remember me
              <span className={styles.srOnly}>
                {" "}
                — remember my email on this device
              </span>
            </label>
            <Link href="/forgot-password" className={styles.textLink}>
              Forgot Password?
            </Link>
          </div>
        </div>
        <FormNotice message={message} />
        <Button type="submit" className={styles.submit} disabled={isSubmitting}>
          {isSubmitting ? "Logging in…" : "Log In"}
        </Button>
        <p className={styles.footer}>
          Don’t have an account? <Link href="/signup">Sign Up</Link>
        </p>
      </form>
    </>
  );
}
