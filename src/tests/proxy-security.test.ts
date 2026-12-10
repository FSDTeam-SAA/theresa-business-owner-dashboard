/** @jest-environment node */
import type { Role } from "@/types/next-auth";
import { NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";
import { proxy } from "@/proxy";

jest.mock("next-auth/jwt", () => ({ getToken: jest.fn() }));
const token = {
  id: "user-1",
  name: "User",
  email: "user@example.com",
  image: "",
  role: "user" as unknown as Role,
  accessToken: "access-token",
  refreshToken: "refresh-token",
  accessTokenExpires: Date.now() + 3600000,
};
const mockedGetToken = jest.mocked(getToken);
afterEach(() => jest.resetAllMocks());

test("production pages have unique nonces and forbid injected inline scripts", async () => {
  const first = await proxy(new NextRequest("https://app.example.com/"));
  const second = await proxy(new NextRequest("https://app.example.com/"));
  const csp = first.headers.get("Content-Security-Policy");
  expect(csp).toContain("'nonce-");
  expect(csp).toContain("frame-ancestors 'none'");
  expect(csp).not.toBe(second.headers.get("Content-Security-Policy"));
  expect(mockedGetToken).not.toHaveBeenCalled();
});

test("guests cannot access dashboard pages", async () => {
  mockedGetToken.mockResolvedValue(null);
  const response = await proxy(
    new NextRequest("https://app.example.com/dashboard"),
  );
  expect(response.status).toBe(307);
  expect(response.headers.get("location")).toBe(
    "https://app.example.com/login?callbackUrl=%2Fdashboard",
  );
});

test("a failed session refresh cannot authorize dashboard access", async () => {
  mockedGetToken.mockResolvedValue({
    ...token,
    role: "business",
    error: "RefreshAccessTokenError",
  });
  const response = await proxy(
    new NextRequest("https://app.example.com/dashboard/settings"),
  );
  expect(response.headers.get("location")).toContain("/login?");
});

test("regular users cannot access dashboard pages", async () => {
  mockedGetToken.mockResolvedValue({
    ...token,
    role: "user" as unknown as Role,
  });
  const response = await proxy(
    new NextRequest("https://app.example.com/dashboard/settings"),
  );
  // Must not redirect to "/" (which bounces back to /dashboard and loops).
  expect(response.headers.get("location")).toBe(
    "https://app.example.com/login?error=AccessDenied",
  );
});

test("admins and bookkeepers are sent back to login", async () => {
  for (const role of ["admin", "bookkeeper"] as const) {
    mockedGetToken.mockResolvedValue({ ...token, role });
    const response = await proxy(
      new NextRequest("https://app.example.com/dashboard/settings"),
    );
    expect(response.headers.get("location")).toBe(
      "https://app.example.com/login?error=AccessDenied",
    );
  }
});

test("business owners can access the dashboard and onboarding application", async () => {
  mockedGetToken.mockResolvedValue({ ...token, role: "business" });
  for (const path of ["/dashboard", "/dashboard/matches", "/apply"]) {
    const response = await proxy(
      new NextRequest(`https://app.example.com${path}`),
    );
    expect(response.headers.get("x-middleware-next")).toBe("1");
  }
});

test("guests cannot open the onboarding application", async () => {
  mockedGetToken.mockResolvedValue(null);
  const response = await proxy(
    new NextRequest("https://app.example.com/apply"),
  );
  expect(response.headers.get("location")).toBe(
    "https://app.example.com/login?callbackUrl=%2Fapply",
  );
});
