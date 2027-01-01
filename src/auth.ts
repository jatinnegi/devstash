import { PrismaAdapter } from "@auth/prisma-adapter";
import bcrypt from "bcryptjs";
import NextAuth, { CredentialsSignin } from "next-auth";
import type { Adapter } from "next-auth/adapters";
import Credentials from "next-auth/providers/credentials";

import authConfig, { CREDENTIALS_FIELDS, EMAIL_NOT_VERIFIED_CODE } from "@/auth.config";
import { prisma } from "@/lib/db";
import { EMAIL_VERIFICATION_ENABLED } from "@/lib/email-verification";
import { checkRateLimit, createRateLimitCode, getClientIp } from "@/lib/rate-limit";
import { signInSchema } from "@/lib/validations/auth";

class EmailNotVerifiedError extends CredentialsSignin {
  code = EMAIL_NOT_VERIFIED_CODE;
}

class RateLimitedError extends CredentialsSignin {
  constructor(reset: number) {
    super();
    this.code = createRateLimitCode(reset);
  }
}

const credentialsProvider = Credentials({
  credentials: CREDENTIALS_FIELDS,
  async authorize(credentials, request) {
    const parsed = signInSchema.safeParse(credentials);
    if (!parsed.success) {
      return null;
    }

    const { email, password } = parsed.data;
    // Checked here because the Auth.js endpoint can be called without the sign-in form.
    const limit = await checkRateLimit("signIn", {
      ip: getClientIp(request.headers),
      account: email,
    });
    if (!limit.success) {
      throw new RateLimitedError(limit.reset);
    }

    const user = await prisma.user.findUnique({
      where: { email },
      select: { id: true, name: true, email: true, image: true, password: true, emailVerified: true },
    });

    // OAuth-only users have no password.
    if (!user?.password) {
      return null;
    }

    const isValid = await bcrypt.compare(password, user.password);
    if (!isValid) {
      return null;
    }

    // Checked after the password so the error doesn't reveal which emails are registered.
    if (EMAIL_VERIFICATION_ENABLED && !user.emailVerified) {
      throw new EmailNotVerifiedError();
    }

    return { id: user.id, name: user.name, email: user.email, image: user.image };
  },
});

// Swap the edge placeholder from `auth.config.ts` for the database-backed provider.
const providers = authConfig.providers.map((provider) =>
  typeof provider !== "function" && provider.id === "credentials"
    ? credentialsProvider
    : provider,
);

const prismaAdapter = PrismaAdapter(prisma);

const adapter: Adapter = {
  ...prismaAdapter,
  // Auth.js links a new OAuth account to whoever is signed in, which would give its owner
  // permanent access. Only allow a user this sign-in just created: no password, no accounts.
  async linkAccount(account) {
    const user = await prisma.user.findUnique({
      where: { id: account.userId },
      select: { password: true, _count: { select: { accounts: true } } },
    });
    if (!user || user.password || user._count.accounts > 0) {
      throw new Error("Linking an OAuth account to an existing user is not allowed");
    }
    await prismaAdapter.linkAccount?.(account);
  },
};

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers,
  adapter,
  session: { strategy: "jwt" },
  callbacks: {
    // JWT sessions can't be revoked on their own, so each read checks the version saved at
    // sign-in. Returning null rejects the session. Not based on `iat`: renewal refreshes it.
    async jwt({ token, user }) {
      if (!token.sub) {
        return null;
      }
      const current = await prisma.user.findUnique({
        where: { id: token.sub },
        select: { sessionVersion: true, isPro: true },
      });
      if (!current) {
        return null;
      }
      // `user` is only set at sign-in.
      if (!user && token.sessionVersion !== current.sessionVersion) {
        return null;
      }
      // Read on every call, so a plan change shows on the next request.
      return { ...token, sessionVersion: current.sessionVersion, isPro: current.isPro };
    },
    session({ session, token }) {
      if (token.sub) {
        session.user.id = token.sub;
      }
      session.user.isPro = token.isPro === true;
      return session;
    },
  },
});
