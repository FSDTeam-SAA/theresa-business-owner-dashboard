/**
 * reCAPTCHA v3 for public forms (proposal addendum 02).
 *
 * The backend verifies the token from the `x-recaptcha-token` header and
 * checks the action name, so pass the action that route expects:
 * register | contact | business_intake | bookkeeper_application.
 *
 * Without NEXT_PUBLIC_RECAPTCHA_SITE_KEY (local dev) no script is loaded and
 * no header is sent; the backend skips the check when it has no secret.
 * Identical copies live in every frontend.
 */
export const RECAPTCHA_HEADER = "x-recaptcha-token";

export type RecaptchaAction =
  "register" | "contact" | "business_intake" | "bookkeeper_application";

type Grecaptcha = {
  ready(callback: () => void): void;
  execute(siteKey: string, options: { action: string }): Promise<string>;
};

declare global {
  interface Window {
    grecaptcha?: Grecaptcha;
  }
}

const siteKey = () => process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY?.trim() || "";

/** CSP origins reCAPTCHA needs; empty when reCAPTCHA is disabled. */
export function recaptchaCspSources() {
  return siteKey()
    ? {
        frame: "https://www.google.com https://recaptcha.google.com",
        img: "https://www.gstatic.com",
      }
    : { frame: "", img: "" };
}

let loading: Promise<Grecaptcha> | null = null;

function loadScript(key: string): Promise<Grecaptcha> {
  if (loading) return loading;
  loading = new Promise<Grecaptcha>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = `https://www.google.com/recaptcha/api.js?render=${encodeURIComponent(key)}`;
    script.async = true;
    script.onload = () => {
      const g = window.grecaptcha;
      if (g) g.ready(() => resolve(g));
      else reject(new Error("reCAPTCHA failed to initialise"));
    };
    script.onerror = () => {
      loading = null; // allow a retry on the next submit
      reject(new Error("reCAPTCHA failed to load"));
    };
    document.head.appendChild(script);
  });
  return loading;
}

/**
 * Returns a fresh token for `action`, or `undefined` when reCAPTCHA is
 * disabled. Tokens expire after ~2 minutes, so call this right before submit.
 */
export async function getRecaptchaToken(
  action: RecaptchaAction,
): Promise<string | undefined> {
  const key = siteKey();
  if (!key || typeof window === "undefined") return undefined;
  const grecaptcha = await loadScript(key);
  return grecaptcha.execute(key, { action });
}

/** Header object to spread into a request; empty when disabled. */
export async function recaptchaHeaders(
  action: RecaptchaAction,
): Promise<Record<string, string>> {
  const token = await getRecaptchaToken(action);
  return token ? { [RECAPTCHA_HEADER]: token } : {};
}
