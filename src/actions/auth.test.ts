import { AuthError, CredentialsSignin } from "next-auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  requestPasswordReset,
  resendVerificationEmail,
  resetPassword,
  signInWithCredentials,
  signInWithGitHub,
} from "@/actions/auth";
import { signIn } from "@/auth";
import { EMAIL_NOT_VERIFIED_CODE } from "@/auth.config";
import { prisma } from "@/lib/db";
import { sendEmailVerification } from "@/lib/email-verification";
import { resetPasswordWithToken, sendPasswordReset } from "@/lib/password-reset";
import { checkRateLimit } from "@/lib/rate-limit";

const flags = vi.hoisted(() => ({ emailVerification: true }));

vi.mock("next/headers", () => ({ headers: vi.fn() }));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));
vi.mock("next/server", () => ({ after: vi.fn() }));
vi.mock("@/auth", () => ({ signIn: vi.fn(), signOut: vi.fn() }));
vi.mock("@/lib/db", () => ({ prisma: { user: { findUnique: vi.fn() } } }));
vi.mock("@/lib/email-verification", () => ({
  get EMAIL_VERIFICATION_ENABLED() {
    return flags.emailVerification;
  },
  sendEmailVerification: vi.fn(),
}));
vi.mock("@/lib/password-reset", () => ({
  resetPasswordWithToken: vi.fn(),
  sendPasswordReset: vi.fn(),
}));
vi.mock("@/lib/rate-limit", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/rate-limit")>()),
  checkRateLimit: vi.fn(),
}));

const EMAIL = "demo@devstash.io";
const IP = "203.0.113.1";
const RATE_LIMIT_MESSAGE = "Too many attempts. Please try again in 1 minute.";

function createFormData(values: Record<string, string>) {
  const formData = new FormData();
  for (const [name, value] of Object.entries(values)) {
    formData.set(name, value);
  }
  return formData;
}

function createSignInError(code: string) {
  const error = new CredentialsSignin();
  error.code = code;
  return error;
}

function blockRateLimit() {
  vi.mocked(checkRateLimit).mockResolvedValue({ success: false, remaining: 0, reset: 0 });
}

beforeEach(() => {
  flags.emailVerification = true;
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.mocked(headers).mockResolvedValue(new Headers({ "x-forwarded-for": IP }) as never);
  vi.mocked(checkRateLimit).mockResolvedValue({ success: true, remaining: 1, reset: 0 });
});

describe("signInWithCredentials", () => {
  const credentials = { email: EMAIL, password: "password" };

  function submit(values: Record<string, string> = {}) {
    return signInWithCredentials(undefined, createFormData({ ...credentials, ...values }));
  }

  it("returns field errors and keeps the email without trying to sign in", async () => {
    expect(await submit({ email: "demo" })).toEqual({
      fieldErrors: { email: ["Enter a valid email address"] },
      email: "demo",
    });
    expect(signIn).not.toHaveBeenCalled();
  });

  it.each([
    ["/items/snippets?item=1", "/items/snippets?item=1"],
    ["https://evil.example", "/dashboard"],
    ["//evil.example", "/dashboard"],
    ["", "/dashboard"],
  ])("redirects callbackUrl %j to %s", async (callbackUrl, redirectTo) => {
    await submit({ callbackUrl });
    expect(signIn).toHaveBeenCalledWith("credentials", { ...credentials, redirectTo });
  });

  it("marks an unverified email so the form can offer a new link", async () => {
    vi.mocked(signIn).mockRejectedValue(createSignInError(EMAIL_NOT_VERIFIED_CODE));
    expect(await submit()).toMatchObject({ unverified: true, email: EMAIL });
  });

  it("returns the wait time when sign-in is rate limited", async () => {
    vi.mocked(signIn).mockRejectedValue(createSignInError("rate_limited_60"));
    expect(await submit()).toEqual({ rateLimitError: RATE_LIMIT_MESSAGE, email: EMAIL });
  });

  it("returns a generic message for wrong credentials", async () => {
    vi.mocked(signIn).mockRejectedValue(new CredentialsSignin());
    expect(await submit()).toEqual({ error: "Invalid email or password", email: EMAIL });
  });

  it("hides the details of other Auth.js errors", async () => {
    vi.mocked(signIn).mockRejectedValue(new AuthError("secret detail"));
    expect(await submit()).toEqual({
      error: "Something went wrong. Please try again.",
      email: EMAIL,
    });
  });

  it("rethrows the redirect of a successful sign-in", async () => {
    const redirectError = new Error("NEXT_REDIRECT");
    vi.mocked(signIn).mockRejectedValue(redirectError);
    await expect(submit()).rejects.toBe(redirectError);
  });
});

describe("signInWithGitHub", () => {
  it("doesn't redirect to another site", async () => {
    await signInWithGitHub(createFormData({ callbackUrl: "//evil.example" }));
    expect(signIn).toHaveBeenCalledWith("github", { redirectTo: "/dashboard" });
  });
});

describe("resendVerificationEmail", () => {
  function mockUser(user: { password: string | null; emailVerified: Date | null } | null) {
    vi.mocked(prisma.user.findUnique).mockResolvedValue(user as never);
  }

  it("sends a new link to an unverified account", async () => {
    mockUser({ password: "hash", emailVerified: null });

    expect(await resendVerificationEmail(EMAIL)).toEqual({
      success: true,
      data: { alreadyVerified: false },
    });
    expect(sendEmailVerification).toHaveBeenCalledWith(EMAIL);
  });

  it.each([
    ["unknown", null],
    ["OAuth-only", { password: null, emailVerified: null }],
  ])("returns the same result for an %s email without sending", async (_name, user) => {
    mockUser(user);

    expect(await resendVerificationEmail(EMAIL)).toEqual({
      success: true,
      data: { alreadyVerified: false },
    });
    expect(sendEmailVerification).not.toHaveBeenCalled();
  });

  it("reports an email that is already verified", async () => {
    mockUser({ password: "hash", emailVerified: new Date() });

    expect(await resendVerificationEmail(EMAIL)).toEqual({
      success: true,
      data: { alreadyVerified: true },
    });
    expect(sendEmailVerification).not.toHaveBeenCalled();
  });

  it("stops at the rate limit", async () => {
    blockRateLimit();

    expect(await resendVerificationEmail(EMAIL)).toEqual({
      success: false,
      error: RATE_LIMIT_MESSAGE,
    });
    expect(checkRateLimit).toHaveBeenCalledWith("resendVerification", { ip: IP, account: EMAIL });
    expect(prisma.user.findUnique).not.toHaveBeenCalled();
  });

  it("does nothing when email verification is turned off", async () => {
    flags.emailVerification = false;

    expect(await resendVerificationEmail(EMAIL)).toMatchObject({ success: false });
    expect(prisma.user.findUnique).not.toHaveBeenCalled();
  });

  it("returns an error when sending fails", async () => {
    mockUser({ password: "hash", emailVerified: null });
    vi.mocked(sendEmailVerification).mockRejectedValue(new Error("Resend down"));

    expect(await resendVerificationEmail(EMAIL)).toEqual({
      success: false,
      error: "Could not send the email. Please try again.",
    });
  });
});

describe("requestPasswordReset", () => {
  it("answers before the account lookup and email run", async () => {
    const result = await requestPasswordReset(undefined, createFormData({ email: EMAIL }));

    expect(result).toEqual({ sent: true, email: EMAIL });
    expect(sendPasswordReset).not.toHaveBeenCalled();

    const callback = vi.mocked(after).mock.calls[0][0] as () => Promise<void>;
    await callback();
    expect(sendPasswordReset).toHaveBeenCalledWith(EMAIL);
  });

  it("only logs a failed send", async () => {
    vi.mocked(sendPasswordReset).mockRejectedValue(new Error("Resend down"));
    await requestPasswordReset(undefined, createFormData({ email: EMAIL }));

    const callback = vi.mocked(after).mock.calls[0][0] as () => Promise<void>;
    await expect(callback()).resolves.toBeUndefined();
    expect(console.error).toHaveBeenCalledOnce();
  });

  it("stops at the rate limit", async () => {
    blockRateLimit();

    expect(await requestPasswordReset(undefined, createFormData({ email: EMAIL }))).toEqual({
      rateLimitError: RATE_LIMIT_MESSAGE,
      email: EMAIL,
    });
    expect(after).not.toHaveBeenCalled();
  });

  it("returns field errors for an invalid email", async () => {
    expect(await requestPasswordReset(undefined, createFormData({ email: "demo" }))).toEqual({
      fieldErrors: { email: ["Enter a valid email address"] },
      email: "demo",
    });
  });
});

describe("resetPassword", () => {
  const values = {
    token: "a".repeat(43),
    password: "new-password",
    confirmPassword: "new-password",
  };

  function submit(overrides: Partial<typeof values> = {}) {
    return resetPassword(undefined, createFormData({ ...values, ...overrides }));
  }

  it("resets the password and redirects to sign-in", async () => {
    vi.mocked(resetPasswordWithToken).mockResolvedValue("reset");

    await submit();

    expect(resetPasswordWithToken).toHaveBeenCalledWith(values.token, values.password);
    expect(redirect).toHaveBeenCalledWith("/sign-in?reset=1");
  });

  it("reports a malformed token as an invalid link", async () => {
    expect(await submit({ token: "short" })).toEqual({ linkError: "invalid" });
    expect(resetPasswordWithToken).not.toHaveBeenCalled();
  });

  it("returns field errors for invalid passwords", async () => {
    expect(await submit({ confirmPassword: "other" })).toEqual({
      fieldErrors: { confirmPassword: ["Passwords do not match"] },
    });
  });

  it.each(["expired", "invalid"] as const)("reports an %s link", async (status) => {
    vi.mocked(resetPasswordWithToken).mockResolvedValue(status);

    expect(await submit()).toEqual({ linkError: status });
    expect(redirect).not.toHaveBeenCalled();
  });

  it("stops at the rate limit before using the token", async () => {
    blockRateLimit();

    expect(await submit()).toEqual({ rateLimitError: RATE_LIMIT_MESSAGE });
    expect(checkRateLimit).toHaveBeenCalledWith("resetPassword", { ip: IP });
    expect(resetPasswordWithToken).not.toHaveBeenCalled();
  });

  it("returns an error when the reset fails", async () => {
    vi.mocked(resetPasswordWithToken).mockRejectedValue(new Error("database down"));

    expect(await submit()).toEqual({ error: "Something went wrong. Please try again." });
    expect(redirect).not.toHaveBeenCalled();
  });
});
