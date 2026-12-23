"use server";

import { AuthError, CredentialsSignin } from "next-auth";
import * as z from "zod";

import { signIn, signOut } from "@/auth";
import { EMAIL_NOT_VERIFIED_CODE } from "@/auth.config";
import { prisma } from "@/lib/db";
import { EMAIL_VERIFICATION_ENABLED, sendEmailVerification } from "@/lib/email-verification";
import { resendVerificationSchema, signInSchema } from "@/lib/validations/auth";

const DEFAULT_REDIRECT = "/dashboard";

export interface SignInState {
  error?: string;
  fieldErrors?: { email?: string[]; password?: string[] };
  email?: string;
  /** Password was correct but the email isn't verified yet. */
  unverified?: boolean;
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

export async function signInWithGitHub(formData: FormData) {
  await signIn("github", { redirectTo: getSafeRedirect(formData.get("callbackUrl")) });
}

export async function signOutUser() {
  await signOut({ redirectTo: "/sign-in" });
}
