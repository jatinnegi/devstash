import type { NextAuthConfig } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import GitHub from "next-auth/providers/github";

export const CREDENTIALS_FIELDS = {
  email: { label: "Email", type: "email" },
  password: { label: "Password", type: "password" },
};

// Edge-compatible config shared by `auth.ts` and `proxy.ts`: no adapter or database access here.
// The Credentials provider is a placeholder; `auth.ts` replaces it with the real password check.
export default {
  pages: { signIn: "/sign-in" },
  providers: [
    GitHub,
    Credentials({
      credentials: CREDENTIALS_FIELDS,
      authorize: () => null,
    }),
  ],
} satisfies NextAuthConfig;
