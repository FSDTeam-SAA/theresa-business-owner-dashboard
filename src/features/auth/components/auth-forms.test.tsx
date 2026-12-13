import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { signIn } from "next-auth/react";
import { LoginForm } from "./login-form";
import { SignupForm } from "./signup-form";
import { ResetPasswordForm } from "./recovery-forms";
import { VerifyEmailForm } from "./verify-email-form";

const replace = jest.fn();
const refresh = jest.fn();
const push = jest.fn();
jest.mock("next/navigation", () => ({
  useRouter: () => ({ replace, refresh, push }),
}));
jest.mock("next-auth/react", () => ({ signIn: jest.fn() }));

beforeEach(() => {
  jest.clearAllMocks();
  localStorage.clear();
  sessionStorage.clear();
});

function fillLogin() {
  fireEvent.change(screen.getByLabelText("Email Address"), {
    target: { value: "hello@example.com" },
  });
  fireEvent.change(screen.getByLabelText("Password", { exact: true }), {
    target: { value: "test-password" },
  });
}

it("keeps rejected login credentials on screen and announces the failure", async () => {
  jest.mocked(signIn).mockResolvedValue({
    error: "CredentialsSignin",
    status: 401,
    ok: false,
    url: null,
  });
  render(<LoginForm />);
  fillLogin();
  fireEvent.click(screen.getByRole("button", { name: "Log In" }));
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Unable to log in",
  );
  expect(screen.getByLabelText("Email Address")).toHaveValue(
    "hello@example.com",
  );
  expect(replace).not.toHaveBeenCalled();
});

it("uses the existing credentials provider and rejects an external redirect", async () => {
  jest.mocked(signIn).mockResolvedValue({
    error: null,
    status: 200,
    ok: true,
    url: "https://evil.example",
  });
  render(<LoginForm callbackUrl="https://evil.example" />);
  fillLogin();
  fireEvent.click(screen.getByRole("button", { name: "Log In" }));
  await waitFor(() => expect(replace).toHaveBeenCalledWith("/dashboard"));
  expect(signIn).toHaveBeenCalledWith(
    "credentials",
    expect.objectContaining({
      email: "hello@example.com",
      password: "test-password",
      redirect: false,
    }),
  );
});

it("switches account type without losing shared fields and validates company name", async () => {
  render(<SignupForm />);
  fireEvent.change(screen.getByLabelText("First Name"), {
    target: { value: "Sarah" },
  });
  fireEvent.click(screen.getByRole("button", { name: "I am a Business" }));
  expect(screen.getByLabelText("First Name")).toHaveValue("Sarah");
  fireEvent.click(screen.getByRole("button", { name: "Sign Up" }));
  await waitFor(() =>
    expect(screen.getByLabelText("Company Name")).toHaveAttribute(
      "aria-invalid",
      "true",
    ),
  );
  expect(
    screen.getByRole("button", { name: "I am a Business" }),
  ).toHaveAttribute("aria-pressed", "true");
  expect(screen.getByRole("alert")).toHaveFocus();
});

it("rejects a callback whose path becomes a protocol-relative redirect", async () => {
  jest
    .mocked(signIn)
    .mockResolvedValue({ error: null, status: 200, ok: true, url: null });
  render(<LoginForm callbackUrl={`${window.location.origin}//evil.example`} />);
  fillLogin();
  fireEvent.click(screen.getByRole("button", { name: "Log In" }));
  await waitFor(() => expect(replace).toHaveBeenCalledWith("/dashboard"));
});

it("preserves a local callback and remembers only the opted-in email", async () => {
  jest
    .mocked(signIn)
    .mockResolvedValue({ error: null, status: 200, ok: true, url: null });
  render(<LoginForm callbackUrl="/marketplace?sort=name" />);
  fillLogin();
  fireEvent.click(screen.getByRole("checkbox", { name: /Remember me/ }));
  fireEvent.click(screen.getByRole("button", { name: "Log In" }));
  await waitFor(() =>
    expect(replace).toHaveBeenCalledWith("/marketplace?sort=name"),
  );
  expect(Object.values(localStorage)).toEqual(["hello@example.com"]);
});

it("accepts a pasted complete OTP and does not pretend verification succeeded", async () => {
  render(<VerifyEmailForm />);
  fireEvent.change(screen.getByLabelText("Verification code"), {
    target: { value: "123456" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Verify" }));
  // Without a recovery session there is nothing to verify against.
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Your reset session has expired",
  );
  expect(push).not.toHaveBeenCalled();
});

it("verifies the OTP with the backend and continues to the reset step", async () => {
  process.env.NEXT_PUBLIC_API_URL = "http://localhost:5001/api/v1";
  sessionStorage.setItem(
    "password-recovery",
    JSON.stringify({ email: "hello@example.com" }),
  );
  global.fetch = jest.fn().mockResolvedValue({
    ok: true,
    status: 200,
    json: async () => ({
      success: true,
      data: { resetToken: "reset-token", expiresInSeconds: 600 },
    }),
  });
  render(<VerifyEmailForm />);
  fireEvent.change(screen.getByLabelText("Verification code"), {
    target: { value: "123456" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Verify" }));
  await waitFor(() => expect(push).toHaveBeenCalledWith("/reset-password"));
  expect(fetch).toHaveBeenCalledWith(
    "http://localhost:5001/api/v1/auth/verify",
    expect.objectContaining({
      method: "POST",
      body: JSON.stringify({ email: "hello@example.com", otp: "123456" }),
    }),
  );
  expect(JSON.parse(sessionStorage.getItem("password-recovery")!)).toEqual({
    email: "hello@example.com",
    resetToken: "reset-token",
  });
});

it("rejects mismatched passwords without reporting a successful change", async () => {
  render(<ResetPasswordForm />);
  fireEvent.change(screen.getByLabelText("Create New Password"), {
    target: { value: "test-password" },
  });
  fireEvent.change(screen.getByLabelText("Confirm New Password"), {
    target: { value: "different-password" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Change Password" }));
  expect(
    await screen.findByText("Passwords do not match."),
  ).toBeInTheDocument();
  expect(replace).not.toHaveBeenCalled();
});


describe("email verification after sign-up (proposal addendum 03)", () => {
  const verifiedJson = {
    ok: true,
    status: 200,
    json: async () => ({ success: true, data: {} }),
  };
  beforeEach(() => {
    process.env.NEXT_PUBLIC_API_URL = "http://localhost:5001/api/v1";
  });

  it("routes an unverified login to the code screen instead of failing", async () => {
    jest.mocked(signIn).mockResolvedValue({
      error: "EMAIL_NOT_VERIFIED",
      status: 401,
      ok: false,
      url: null,
    });
    render(<LoginForm />);
    fillLogin();
    fireEvent.click(screen.getByRole("button", { name: "Log In" }));
    await waitFor(() =>
      expect(push).toHaveBeenCalledWith("/verify-email?mode=signup"),
    );
    expect(sessionStorage.getItem("email-verification")).toBe(
      "hello@example.com",
    );
    // The password is never written to browser storage.
    expect(JSON.stringify({ ...sessionStorage, ...localStorage })).not.toContain(
      "test-password",
    );
  });

  it("confirms the registration code with /auth/verify-email, not the reset endpoint", async () => {
    sessionStorage.setItem("email-verification", "hello@example.com");
    global.fetch = jest.fn().mockResolvedValue(verifiedJson);
    render(<VerifyEmailForm mode="signup" />);
    fireEvent.change(screen.getByLabelText("Verification code"), {
      target: { value: "123456" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Verify" }));
    await waitFor(() =>
      expect(replace).toHaveBeenCalledWith("/login?verified=1"),
    );
    expect(fetch).toHaveBeenCalledWith(
      "http://localhost:5001/api/v1/auth/verify-email",
      expect.objectContaining({
        body: JSON.stringify({ email: "hello@example.com", otp: "123456" }),
      }),
    );
    expect(sessionStorage.getItem("email-verification")).toBeNull();
  });

  it("finishes the interrupted sign-in after verification", async () => {
    jest
      .mocked(signIn)
      .mockResolvedValueOnce({
        error: "EMAIL_NOT_VERIFIED",
        status: 401,
        ok: false,
        url: null,
      })
      .mockResolvedValueOnce({ error: null, status: 200, ok: true, url: null });
    const first = render(<LoginForm />);
    fillLogin();
    fireEvent.click(screen.getByRole("button", { name: "Log In" }));
    await waitFor(() => expect(push).toHaveBeenCalled());
    first.unmount();

    render(<LoginForm verified />);
    await waitFor(() => expect(signIn).toHaveBeenCalledTimes(2));
    expect(signIn).toHaveBeenLastCalledWith("credentials", {
      email: "hello@example.com",
      password: "test-password",
      redirect: false,
    });
    expect(screen.getByLabelText("Email Address")).toHaveValue(
      "hello@example.com",
    );
  });

  it("sends a new account to verification when the backend requires it", async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      status: 201,
      json: async () => ({ success: true, data: { _id: "u1" } }),
    });
    jest.mocked(signIn).mockResolvedValue({
      error: "EMAIL_NOT_VERIFIED",
      status: 401,
      ok: false,
      url: null,
    });
    render(<SignupForm defaultAccountType="bookkeeper" />);
    fireEvent.change(screen.getByLabelText("First Name"), {
      target: { value: "Sarah" },
    });
    fireEvent.change(screen.getByLabelText("Last Name"), {
      target: { value: "Chen" },
    });
    fireEvent.change(screen.getByLabelText("Email Address"), {
      target: { value: "sarah@example.com" },
    });
    fireEvent.change(screen.getByLabelText("Password", { exact: true }), {
      target: { value: "secret-pass" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Sign Up" }));
    await waitFor(() =>
      expect(push).toHaveBeenCalledWith("/verify-email?mode=signup"),
    );
    expect(fetch).toHaveBeenCalledWith(
      "http://localhost:5001/api/v1/auth/register",
      expect.objectContaining({ method: "POST" }),
    );
    expect(sessionStorage.getItem("email-verification")).toBe(
      "sarah@example.com",
    );
  });
});

describe("business sign-up", () => {
  it("sends the company name so the intake form can pre-fill it", async () => {
    const originalFetch = global.fetch;
    const originalApiUrl = process.env.NEXT_PUBLIC_API_URL;
    process.env.NEXT_PUBLIC_API_URL = "http://localhost:5001/api/v1";
    // jsdom has neither fetch nor AbortSignal.timeout.
    const originalTimeout = AbortSignal.timeout;
    AbortSignal.timeout = () => new AbortController().signal;
    const fetchSpy = jest.fn().mockResolvedValue({
      ok: true,
      status: 201,
      json: async () => ({ success: true, data: {} }),
    });
    global.fetch = fetchSpy as unknown as typeof fetch;
    jest
      .mocked(signIn)
      .mockResolvedValue({ error: "stop", status: 401, ok: false, url: null });
    render(<SignupForm defaultAccountType="business" />);
    fireEvent.change(screen.getByLabelText("First Name"), {
      target: { value: "Sarah" },
    });
    fireEvent.change(screen.getByLabelText("Last Name"), {
      target: { value: "Lee" },
    });
    fireEvent.change(screen.getByLabelText("Company Name"), {
      target: { value: "Acme Bakery" },
    });
    fireEvent.change(screen.getByLabelText("Email Address"), {
      target: { value: "sarah@example.com" },
    });
    fireEvent.change(screen.getByLabelText("Password", { exact: true }), {
      target: { value: "secret-pass" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Sign Up" }));
    await waitFor(() => expect(fetchSpy).toHaveBeenCalled());
    const [url, init] = fetchSpy.mock.calls[0];
    expect(String(url)).toContain("/auth/register");
    expect(JSON.parse(String(init?.body))).toMatchObject({
      role: "business",
      companyName: "Acme Bakery",
    });
    global.fetch = originalFetch;
    AbortSignal.timeout = originalTimeout;
    process.env.NEXT_PUBLIC_API_URL = originalApiUrl;
  });
});
