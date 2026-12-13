import { getApiUrl } from "@/lib/api-url";
import { recaptchaHeaders } from "@/lib/recaptcha";

/** Error carrying the backend's user-facing message and stable `code`, if any. */
export class AuthApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code?: string,
  ) {
    super(message);
    this.name = "AuthApiError";
  }
}

type Envelope<T> = {
  success?: boolean;
  message?: string;
  code?: string;
  data?: T;
};

/** POSTs to a public (unauthenticated) backend endpoint and unwraps `data`. */
export async function postPublic<T>(
  path: string,
  body: unknown,
  headers: Record<string, string> = {},
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${getApiUrl()}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...headers },
      body: JSON.stringify(body),
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(10_000),
    });
  } catch {
    throw new AuthApiError("Unable to connect. Please try again.", 0);
  }
  const json = (await response.json().catch(() => ({}))) as Envelope<T>;
  if (!response.ok || json.success === false) {
    throw new AuthApiError(
      typeof json.message === "string" && json.message
        ? json.message
        : "Something went wrong. Please try again.",
      response.status,
      typeof json.code === "string" ? json.code : undefined,
    );
  }
  return json.data as T;
}

export type AccountRole = "bookkeeper" | "business";

export async function registerAccount(input: {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  role: AccountRole;
  /** Business accounts only; pre-fills the owner intake form. */
  companyName?: string;
}) {
  return postPublic<unknown>(
    "/auth/register",
    input,
    await recaptchaHeaders("register"),
  );
}

/** Confirms the 6-digit code emailed at registration (not the reset code). */
export function verifyAccountEmail(email: string, otp: string) {
  return postPublic<unknown>("/auth/verify-email", { email, otp });
}

/** Re-sends the registration code (60 s cooldown; generic response). */
export function resendAccountVerification(email: string) {
  return postPublic<unknown>("/auth/resend-verification", { email });
}

/** Sign-in error NextAuth reports when the account's email is unverified. */
export const EMAIL_NOT_VERIFIED = "EMAIL_NOT_VERIFIED";

// Email awaiting verification, kept for this tab so the code page survives reloads.
const VERIFICATION_KEY = "email-verification";

export function readVerificationEmail(): string | null {
  try {
    return sessionStorage.getItem(VERIFICATION_KEY);
  } catch {
    return null;
  }
}

export function writeVerificationEmail(email: string | null) {
  try {
    if (email) sessionStorage.setItem(VERIFICATION_KEY, email);
    else sessionStorage.removeItem(VERIFICATION_KEY);
  } catch {
    /* Verification still works within the page when storage is blocked. */
  }
}

/**
 * Credentials held **in memory only** (never storage) so the user is signed in
 * right after verifying. Lost on reload, in which case they simply log in.
 */
type HeldCredentials = { email: string; password: string; role?: AccountRole };
let heldCredentials: HeldCredentials | null = null;

export function holdCredentials(
  email: string,
  password: string,
  role?: AccountRole,
) {
  heldCredentials = { email, password, role };
}

/** Returns and forgets held credentials for `email`, if any. */
export function takeHeldCredentials(email?: string | null) {
  const held = heldCredentials;
  heldCredentials = null;
  return held && (!email || held.email === email) ? held : null;
}

export function requestPasswordReset(email: string) {
  return postPublic<unknown>("/auth/forgot-password", { email });
}

export function verifyResetCode(email: string, otp: string) {
  return postPublic<{ resetToken: string; expiresInSeconds: number }>(
    "/auth/verify",
    { email, otp },
  );
}

export function resetPassword(input: {
  email: string;
  resetToken: string;
  newPassword: string;
}) {
  return postPublic<unknown>("/auth/reset-password", input);
}

// The reset flow spans three pages; keep its state for this tab only.
const RECOVERY_KEY = "password-recovery";

type RecoveryState = { email: string; resetToken?: string };

export function readRecoveryState(): RecoveryState | null {
  try {
    const raw = sessionStorage.getItem(RECOVERY_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<RecoveryState>;
    return typeof parsed.email === "string"
      ? { email: parsed.email, resetToken: parsed.resetToken }
      : null;
  } catch {
    return null;
  }
}

export function writeRecoveryState(state: RecoveryState | null) {
  try {
    if (state) sessionStorage.setItem(RECOVERY_KEY, JSON.stringify(state));
    else sessionStorage.removeItem(RECOVERY_KEY);
  } catch {
    /* Recovery still works within the page when storage is blocked. */
  }
}

export function errorMessage(error: unknown) {
  return error instanceof AuthApiError
    ? error.message
    : "Something went wrong. Please try again.";
}
