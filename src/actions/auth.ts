"use server";

import { AuthError, CredentialsSignin } from "next-auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { after } from "next/server";
import * as z from "zod";

import { signIn, signOut } from "@/auth";
import { EMAIL_NOT_VERIFIED_CODE } from "@/auth.config";
import { prisma } from "@/lib/db";
import { EMAIL_VERIFICATION_ENABLED, sendEmailVerification } from "@/lib/email-verification";
import { resetPasswordWithToken, sendPasswordReset } from "@/lib/password-reset";
import {
  checkRateLimit,
  getClientIp,
  getRateLimitMessage,
  getRetryAfterSeconds,
  parseRateLimitCode,
} from "@/lib/rate-limit";
import {
  forgotPasswordSchema,
  resendVerificationSchema,
  resetPasswordSchema,
  signInSchema,
} from "@/lib/validations/auth";

const DEFAULT_REDIRECT = "/dashboard";

export interface SignInState {
  error?: string;
  fieldErrors?: { email?: string[]; password?: string[] };
  email?: string;
  /** Password was correct but the email isn't verified yet. */
  unverified?: boolean;
  rateLimitError?: string;
}

export interface ForgotPasswordState {
  fieldErrors?: { email?: string[] };
  email?: string;
  /** The request went through; shown the same whether or not the account exists. */
  sent?: boolean;
  rateLimitError?: string;
}

export interface ResetPasswordState {
  error?: string;
  fieldErrors?: { password?: string[]; confirmPassword?: string[] };
  /** The link is expired or invalid, so the form can't be used again. */
  linkError?: "expired" | "invalid";
  rateLimitError?: string;
}

export type ResendVerificationResult =
  | { success: true; data: { alreadyVerified: boolean } }
  | { success: false; error: string };

// Only allow same-site paths, so `callbackUrl` can't send users to another origin.
function getSafeRedirect(value: FormDataEntryValue | null): string {
  if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//")) {
    return DEFAULT_REDIRECT;
  }
  return value;
}

export async function signInWithCredentials(
  _prevState: SignInState | undefined,
  formData: FormData,
): Promise<SignInState> {
  const email = formData.get("email");
  const parsed = signInSchema.safeParse({ email, password: formData.get("password") });
  if (!parsed.success) {
    return {
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
      email: typeof email === "string" ? email : undefined,
    };
  }

  try {
    await signIn("credentials", {
      ...parsed.data,
      redirectTo: getSafeRedirect(formData.get("callbackUrl")),
    });
  } catch (error) {
    if (error instanceof CredentialsSignin && error.code === EMAIL_NOT_VERIFIED_CODE) {
      return {
        error: "Verify your email before signing in. Check your inbox for the link.",
        email: parsed.data.email,
        unverified: true,
      };
    }
    const retryAfter = error instanceof CredentialsSignin ? parseRateLimitCode(error.code) : null;
    if (retryAfter !== null) {
      return { rateLimitError: getRateLimitMessage(retryAfter), email: parsed.data.email };
    }
    if (error instanceof AuthError) {
      return {
        error:
          error.type === "CredentialsSignin"
            ? "Invalid email or password"
            : "Something went wrong. Please try again.",
        email: parsed.data.email,
      };
    }
    // Successful sign-in throws a Next.js redirect; let it through.
    throw error;
  }
  return {};
}

// Reports an already-verified email so the user isn't told to wait for an email that won't come.
// That reveals the email is registered, which `POST /api/auth/register` already does with a 409.
// Unknown and OAuth-only emails get the same result as a sent email.
export async function resendVerificationEmail(
  email: string,
): Promise<ResendVerificationResult> {
  const parsed = resendVerificationSchema.safeParse({ email });
  if (!parsed.success) {
    return { success: false, error: "Enter a valid email address" };
  }
  if (!EMAIL_VERIFICATION_ENABLED) {
    return { success: false, error: "Email verification is turned off." };
  }

  const limit = await checkRateLimit("resendVerification", {
    ip: getClientIp(await headers()),
    account: parsed.data.email,
  });
  if (!limit.success) {
    return { success: false, error: getRateLimitMessage(getRetryAfterSeconds(limit.reset)) };
  }

  try {
    const user = await prisma.user.findUnique({
      where: { email: parsed.data.email },
      select: { password: true, emailVerified: true },
    });
    if (user?.password && user.emailVerified) {
      return { success: true, data: { alreadyVerified: true } };
    }
    if (user?.password) {
      await sendEmailVerification(parsed.data.email);
    }
    return { success: true, data: { alreadyVerified: false } };
  } catch (error) {
    console.error("Resending the verification email failed", error);
    return { success: false, error: "Could not send the email. Please try again." };
  }
}

// The lookup and email run after the response, so every valid email gets the same result
// in the same time; timing or a failed send can't reveal which accounts exist.
export async function requestPasswordReset(
  _prevState: ForgotPasswordState | undefined,
  formData: FormData,
): Promise<ForgotPasswordState> {
  const email = formData.get("email");
  const parsed = forgotPasswordSchema.safeParse({ email });
  if (!parsed.success) {
    return {
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
      email: typeof email === "string" ? email : undefined,
    };
  }

  const { email: validEmail } = parsed.data;
  // Counts every email, registered or not, so hitting the limit doesn't reveal an account.
  const limit = await checkRateLimit("forgotPassword", {
    ip: getClientIp(await headers()),
    account: validEmail,
  });
  if (!limit.success) {
    return {
      rateLimitError: getRateLimitMessage(getRetryAfterSeconds(limit.reset)),
      email: validEmail,
    };
  }

  after(async () => {
    try {
      await sendPasswordReset(validEmail);
    } catch (error) {
      console.error("Sending the password reset email failed", error);
    }
  });
  return { sent: true, email: validEmail };
}

export async function resetPassword(
  _prevState: ResetPasswordState | undefined,
  formData: FormData,
): Promise<ResetPasswordState> {
  const parsed = resetPasswordSchema.safeParse({
    token: formData.get("token"),
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  });
  if (!parsed.success) {
    const { token, ...fieldErrors } = z.flattenError(parsed.error).fieldErrors;
    return token ? { linkError: "invalid" } : { fieldErrors };
  }

  const limit = await checkRateLimit("resetPassword", { ip: getClientIp(await headers()) });
  if (!limit.success) {
    return { rateLimitError: getRateLimitMessage(getRetryAfterSeconds(limit.reset)) };
  }

  let result;
  try {
    result = await resetPasswordWithToken(parsed.data.token, parsed.data.password);
  } catch (error) {
    console.error("Resetting the password failed", error);
    return { error: "Something went wrong. Please try again." };
  }
  if (result !== "reset") {
    return { linkError: result };
  }
  redirect("/sign-in?reset=1");
}

export async function signInWithGitHub(formData: FormData) {
  await signIn("github", { redirectTo: getSafeRedirect(formData.get("callbackUrl")) });
}

export async function signOutUser() {
  await signOut({ redirectTo: "/sign-in" });
}
