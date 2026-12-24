import type { NextAuthConfig } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import GitHub from "next-auth/providers/github";

export const CREDENTIALS_FIELDS = {
  email: { label: "Email", type: "email" },
  password: { label: "Password", type: "password" },
};

// `code` of the CredentialsSignin error thrown for an unverified email.
export const EMAIL_NOT_VERIFIED_CODE = "email_not_verified";

// Edge-compatible config shared by `auth.ts` and `proxy.ts`: no adapter or database access here.
// The Credentials provider is a placeholder; `auth.ts` replaces it with the real password check.
export default {
  pages: { signIn: "/sign-in", error: "/sign-in" },
  providers: [
    GitHub,
    Credentials({
      credentials: CREDENTIALS_FIELDS,
      authorize: () => null,
    }),
  ],
} satisfies NextAuthConfig;
