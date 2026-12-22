import type { NextAuthConfig } from "next-auth";
import GitHub from "next-auth/providers/github";

// Edge-compatible config shared by `auth.ts` and `proxy.ts`: no adapter or database access here.
export default {
  providers: [GitHub],
} satisfies NextAuthConfig;
