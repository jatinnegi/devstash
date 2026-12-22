"use server";

import { AuthError } from "next-auth";
import * as z from "zod";

import { signIn, signOut } from "@/auth";
import { signInSchema } from "@/lib/validations/auth";

const DEFAULT_REDIRECT = "/dashboard";

export interface SignInState {
  error?: string;
  fieldErrors?: { email?: string[]; password?: string[] };
  email?: string;
}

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

export async function signInWithGitHub(formData: FormData) {
  await signIn("github", { redirectTo: getSafeRedirect(formData.get("callbackUrl")) });
}

export async function signOutUser() {
  await signOut({ redirectTo: "/sign-in" });
}
