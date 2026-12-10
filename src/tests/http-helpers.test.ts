/** @jest-environment node */
import { AxiosError, AxiosHeaders } from "axios";
import {
  applyServerErrors,
  getErrorCode,
  getErrorMessage,
  toFormData,
} from "@/lib/http";

jest.mock("@/lib/api", () => ({ api: {} }));

const apiError = (status: number, data: unknown) =>
  new AxiosError("fail", "ERR_BAD_REQUEST", undefined, undefined, {
    status,
    statusText: "",
    data,
    headers: {},
    config: { headers: new AxiosHeaders() },
  });

describe("backend error helpers", () => {
  it("reads the stable error code", () => {
    expect(
      getErrorCode(apiError(403, { message: "x", code: "RECAPTCHA_FAILED" })),
    ).toBe("RECAPTCHA_FAILED");
    expect(getErrorCode(apiError(400, { message: "x" }))).toBeUndefined();
    expect(getErrorCode(new Error("plain"))).toBeUndefined();
  });

  it("maps validation errors onto known form fields only", () => {
    const setError = jest.fn();
    const error = apiError(400, {
      message: "Validation Error",
      errorSources: [
        { path: "email", message: "Valid email is required" },
        { path: "__proto__", message: "ignored" },
        { path: "", message: "general" },
      ],
    });
    expect(applyServerErrors(error, setError, ["email", "password"])).toBe(true);
    expect(setError).toHaveBeenCalledTimes(1);
    expect(setError).toHaveBeenCalledWith("email", {
      type: "server",
      message: "Valid email is required",
    });
    expect(applyServerErrors(apiError(500, {}), setError, ["email"])).toBe(
      false,
    );
  });

  it("joins message and detail for display", () => {
    expect(
      getErrorMessage(
        apiError(409, {
          message: "Conflict",
          errorSources: [{ path: "", message: "Contract cannot be signed" }],
        }),
      ),
    ).toBe("Conflict: Contract cannot be signed");
  });
});

describe("toFormData", () => {
  it("JSON-encodes arrays/objects and repeats files in order", () => {
    const a = new Blob(["a"]);
    const b = new Blob(["b"]);
    const form = toFormData(
      {
        firstName: "Sarah",
        skills: ["Payroll", "Xero"],
        certifications: [{ title: "Xero Advisor", year: 2021 }],
        hourlyRate: 45,
        skipped: undefined,
        empty: null,
      },
      { certificateDocuments: [a, b], profilePicture: null },
    );
    expect(form.get("firstName")).toBe("Sarah");
    expect(form.get("skills")).toBe('["Payroll","Xero"]');
    expect(form.get("certifications")).toBe(
      '[{"title":"Xero Advisor","year":2021}]',
    );
    expect(form.get("hourlyRate")).toBe("45");
    expect(form.has("skipped")).toBe(false);
    expect(form.has("empty")).toBe(false);
    expect(form.getAll("certificateDocuments")).toHaveLength(2);
    expect(form.has("profilePicture")).toBe(false);
  });
});

describe("role handoff", () => {
  // dashboard-url reads its env at import time, so load it after setting env.
  let getDashboardUrl: (role: string | undefined) => string | null;
  beforeEach(() => {
    process.env.NEXT_PUBLIC_ADMIN_DASHBOARD_URL = "https://admin.example.com";
    process.env.NEXT_PUBLIC_BOOKKEEPER_DASHBOARD_URL =
      "https://bookkeeper.example.com/";
    jest.isolateModules(() => {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      ({ getDashboardUrl } = require("@/lib/dashboard-url"));
    });
  });

  it("sends admins to the admin app's home (it has no /dashboard route)", () => {
    expect(getDashboardUrl("admin")).toBe("https://admin.example.com/");
    expect(getDashboardUrl("bookkeeper")).toBe(
      "https://bookkeeper.example.com/dashboard",
    );
    expect(getDashboardUrl("unknown")).toBeNull();
  });
});
