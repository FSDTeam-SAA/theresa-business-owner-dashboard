// src/app/api/auth/[...nextauth]/route.ts

import NextAuth from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { z } from "zod";
import { getApiUrl } from "@/lib/api-url";
import { authCookies } from "@/lib/auth-cookies";
import type { Role } from "@/types/next-auth";
import {
  ensureFreshToken,
  extractRefreshToken,
  getTokenExpiry,
  LOGIN_ERRORS,
  readErrorCode,
} from "@/lib/backend-session";

// Roles allowed to hold a session in this app (keep in sync with src/proxy.ts).
const ALLOWED_ROLES = new Set<string>(["business"]);

const credentialsSchema = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(1).max(1024),
});

// Mirrors POST /api/v1/auth/login → { data: { accessToken, user } }.
// The refresh token arrives as an httpOnly `Set-Cookie`; it is captured
// server-side (see src/lib/backend-session.ts) and never sent to the browser.
const loginResponseSchema = z.object({
  data: z.object({
    user: z
      .object({
        _id: z.string().min(1).optional(),
        id: z.string().min(1).optional(),
        firstName: z.string().nullish(),
        lastName: z.string().nullish(),
        // The API redacts contact fields from login responses, so email is
        // usually absent; the submitted credentials email is used instead.
        email: z.string().email().optional(),
        profilePicture: z.string().nullish(),
        role: z.string().min(1),
      })
      .refine((user) => Boolean(user._id || user.id)),
    accessToken: z.string().min(1),
  }),
});

async function login(email: string, password: string) {
  let res: Response;
  try {
    res = await fetch(`${getApiUrl()}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(10_000),
    });
  } catch {
    return null;
  }
  if (!res.ok) {
    // Surfaced to the form as `signIn(...).error` so it can route to verify-email.
    if ((await readErrorCode(res)) === LOGIN_ERRORS.emailNotVerified) {
      throw new Error(LOGIN_ERRORS.emailNotVerified);
    }
    return null;
  }
  try {
    const { data } = loginResponseSchema.parse(await res.json());
    return { data, refreshToken: extractRefreshToken(res.headers) };
  } catch {
    return null;
  }
}

const handler = NextAuth({
  pages: { signIn: "/login" },
  providers: [
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const parsed = credentialsSchema.safeParse(credentials);
        if (!parsed.success) return null;

        const result = await login(parsed.data.email, parsed.data.password);
        if (!result) return null;
        const { user, accessToken } = result.data;
        if (!ALLOWED_ROLES.has(user.role)) return null;
        const name =
          [user.firstName, user.lastName].filter(Boolean).join(" ").trim() ||
          parsed.data.email;
        return {
          id: (user._id || user.id)!,
          name,
          email: user.email ?? parsed.data.email,
          image: user.profilePicture ?? "",
          role: user.role as Role,
          token: accessToken,
          refreshToken: result.refreshToken,
        };
      },
    }),
  ],

  session: {
    strategy: "jwt",
  },

  callbacks: {
    async jwt({ token, user }) {
      // Initial sign in
      if (user) {
        return {
          ...token,
          id: user.id,
          name: user.name,
          email: user.email,
          image: user.image,
          role: user.role,
          accessToken: user.token,
          accessTokenExpires: getTokenExpiry(user.token),
          refreshToken: user.refreshToken,
          error: undefined,
        };
      }

      // Identity and permissions come only from the authenticated backend.
      // Client-supplied session updates must never overwrite signed claims.
      // Near expiry, refresh server-side with the stored refresh token.
      return ensureFreshToken(token, getApiUrl());
    },

    async session({ session, token }) {
      if (token) {
        session.user = {
          ...session.user,
          id: token.id,
          name: token.name,
          email: token.email,
          image: token.image,
          role: token.role,
        };
        // Never copy `token.refreshToken` here: the session is readable by JS.
        session.accessToken = token.error ? "" : token.accessToken;
        session.error = token.error;
      }
      return session;
    },
  },

  useSecureCookies: process.env.NODE_ENV === "production",
  cookies: authCookies,
  secret: process.env.NEXTAUTH_SECRET,
});

export { handler as GET, handler as POST };
