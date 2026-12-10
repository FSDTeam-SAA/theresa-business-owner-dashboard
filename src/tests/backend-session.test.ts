/** @jest-environment node */
import {
  ensureFreshToken,
  extractRefreshToken,
  getTokenExpiry,
  needsRefresh,
  readErrorCode,
  REFRESH_SKEW_MS,
} from "@/lib/backend-session";

const API = "https://api.example.com/api/v1";

/** Unsigned JWT with the given `exp` (seconds). The backend verifies signatures. */
const jwtWithExp = (exp: number) =>
  `h.${Buffer.from(JSON.stringify({ exp })).toString("base64url")}.s`;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });

describe("extractRefreshToken", () => {
  it("reads the refreshToken cookie among several Set-Cookie headers", () => {
    const headers = new Headers();
    headers.append("Set-Cookie", "other=1; Path=/");
    headers.append(
      "Set-Cookie",
      "refreshToken=abc.def%3D; Max-Age=604800; Path=/; HttpOnly; SameSite=Lax",
    );
    expect(extractRefreshToken(headers)).toBe("abc.def=");
  });

  it("returns undefined when the cookie is absent", () => {
    expect(extractRefreshToken(new Headers())).toBeUndefined();
  });
});

describe("token expiry", () => {
  it("reads exp from the JWT payload", () => {
    expect(getTokenExpiry(jwtWithExp(2_000_000_000))).toBe(2_000_000_000_000);
  });

  it("refreshes inside the skew window, not before", () => {
    const now = 1_000_000;
    expect(needsRefresh(now + REFRESH_SKEW_MS + 1, now)).toBe(false);
    expect(needsRefresh(now + REFRESH_SKEW_MS, now)).toBe(true);
    expect(needsRefresh(undefined, now)).toBe(true);
  });
});

describe("ensureFreshToken", () => {
  const base = {
    accessToken: "old",
    accessTokenExpires: Date.now() - 1,
    refreshToken: "refresh-1",
  };

  it("keeps a token that is not near expiry without calling the API", async () => {
    const fetchImpl = jest.fn();
    const token = { ...base, accessTokenExpires: Date.now() + 3_600_000 };
    expect(await ensureFreshToken(token, API, fetchImpl)).toBe(token);
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("refreshes server-side by sending the refresh cookie", async () => {
    const exp = Math.floor(Date.now() / 1000) + 3600;
    const fetchImpl = jest
      .fn()
      .mockResolvedValue(json({ data: { accessToken: jwtWithExp(exp) } }));
    const result = await ensureFreshToken(base, API, fetchImpl);
    expect(fetchImpl).toHaveBeenCalledWith(
      `${API}/auth/refresh`,
      expect.objectContaining({
        method: "POST",
        headers: { Cookie: "refreshToken=refresh-1" },
        // Never follow redirects or cache a credential-bearing request.
        redirect: "error",
        cache: "no-store",
        signal: expect.any(AbortSignal),
      }),
    );
    expect(result).toMatchObject({
      accessToken: jwtWithExp(exp),
      accessTokenExpires: exp * 1000,
      refreshToken: "refresh-1",
      error: undefined,
    });
  });

  it("ends the session when the backend rejects the refresh token", async () => {
    const fetchImpl = jest
      .fn()
      .mockResolvedValue(json({ message: "Invalid" }, 401));
    const result = await ensureFreshToken(base, API, fetchImpl);
    expect(result).toMatchObject({
      accessToken: "",
      refreshToken: undefined,
      error: "RefreshAccessTokenError",
    });
  });

  it("ends the session when there is no refresh token", async () => {
    const result = await ensureFreshToken(
      { ...base, refreshToken: undefined },
      API,
      jest.fn(),
    );
    expect(result).toMatchObject({
      accessToken: "",
      error: "RefreshAccessTokenError",
    });
  });

  it("keeps the session on a network failure so a blip doesn't log users out", async () => {
    const fetchImpl = jest
      .fn()
      .mockRejectedValue(new TypeError("fetch failed"));
    const result = await ensureFreshToken(base, API, fetchImpl);
    expect(result).toBe(base);
  });

  it("never retries a session that already ended", async () => {
    const fetchImpl = jest.fn();
    const dead = { ...base, error: "RefreshAccessTokenError" as const };
    expect(await ensureFreshToken(dead, API, fetchImpl)).toBe(dead);
    expect(fetchImpl).not.toHaveBeenCalled();
  });
});

describe("readErrorCode", () => {
  it("reads the backend error code without consuming the body", async () => {
    const res = json({ message: "Verify", code: "EMAIL_NOT_VERIFIED" }, 403);
    expect(await readErrorCode(res)).toBe("EMAIL_NOT_VERIFIED");
    expect(await res.json()).toMatchObject({ message: "Verify" });
  });

  it("returns undefined for non-JSON bodies", async () => {
    expect(await readErrorCode(new Response("oops", { status: 500 }))).toBe(
      undefined,
    );
  });
});
