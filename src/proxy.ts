import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";
import { SESSION_COOKIE } from "@/lib/auth-cookies";
import { recaptchaCspSources } from "@/lib/recaptcha";

// Roles allowed into the business owner dashboard and onboarding application.
// Keep in sync with the role names issued by the backend.
const DASHBOARD_ROLES = new Set(["BUSINESS"]);
const PROTECTED_PREFIXES = ["/dashboard", "/apply"];

function isProtectedPath(pathname: string) {
  return PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

export async function proxy(request: NextRequest) {
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const isDev = process.env.NODE_ENV !== "production";
  const apiOrigin = process.env.NEXT_PUBLIC_API_URL
    ? new URL(process.env.NEXT_PUBLIC_API_URL).origin
    : "";
  const recaptcha = recaptchaCspSources();
  const csp = [
    "default-src 'self'",
    // Stripe.js must load from js.stripe.com for PCI-compliant card entry.
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic' https://js.stripe.com${isDev ? " 'unsafe-eval'" : ""}`,
    // Radix and motion components use inline style attributes.
    "style-src 'self' 'unsafe-inline'",
    `img-src 'self' data: blob: https://img.freepik.com https://res.cloudinary.com https://api.dicebear.com${recaptcha.img ? ` ${recaptcha.img}` : ""}`,
    "font-src 'self'",
    `connect-src 'self' ${apiOrigin} https://api.stripe.com${isDev ? " ws: wss:" : ""}`,
    // One frame-src only (browsers ignore duplicates): Stripe + reCAPTCHA iframes.
    `frame-src https://js.stripe.com https://hooks.stripe.com${recaptcha.frame ? ` ${recaptcha.frame}` : ""}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    ...(!isDev ? ["upgrade-insecure-requests"] : []),
  ].join("; ");
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", csp);

  let response: NextResponse;
  const { pathname } = request.nextUrl;
  if (isProtectedPath(pathname)) {
    const token = await getToken({ req: request, cookieName: SESSION_COOKIE });
    if (!token || token.error === "RefreshAccessTokenError") {
      const callbackUrl = encodeURIComponent(pathname);
      response = NextResponse.redirect(
        new URL(`/login?callbackUrl=${callbackUrl}`, request.url),
      );
    } else if (!DASHBOARD_ROLES.has(token.role?.toUpperCase() ?? "")) {
      // "/" redirects back into /dashboard, so send wrong roles to login instead.
      response = NextResponse.redirect(
        new URL("/login?error=AccessDenied", request.url),
      );
    } else {
      response = NextResponse.next({ request: { headers: requestHeaders } });
    }
  } else {
    response = NextResponse.next({ request: { headers: requestHeaders } });
  }
  response.headers.set("Content-Security-Policy", csp);
  return response;
}

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|assets|favicon.ico|sitemap.xml|robots.txt).*)",
  ],
};
