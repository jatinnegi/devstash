import "server-only";

import { createHash, randomBytes } from "node:crypto";

import { prisma } from "@/lib/db";
import { sendVerificationEmail } from "@/lib/email";

/**
 * Off by default, so development works without a sender domain verified in Resend.
 * Set `EMAIL_VERIFICATION_ENABLED=true` in production.
 */
export const EMAIL_VERIFICATION_ENABLED = process.env.EMAIL_VERIFICATION_ENABLED === "true";

const TOKEN_TTL_MS = 24 * 60 * 60 * 1000;
const DEV_APP_URL = "http://localhost:3000";

export type VerifyEmailResult = "verified" | "expired" | "invalid";

// Only the hash is stored, so a leaked database row can't be used as a link.
function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

// Links use a configured URL, never the request's Host header, which a client controls.
function getAppUrl() {
  const appUrl = process.env.APP_URL;
  if (appUrl) {
    return appUrl.replace(/\/$/, "");
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error("APP_URL is not set");
  }
  return DEV_APP_URL;
}

/** Replaces any earlier link for this email with a new one and emails it. */
export async function sendEmailVerification(email: string) {
  const token = randomBytes(32).toString("base64url");

  await prisma.$transaction([
    prisma.verificationToken.deleteMany({ where: { identifier: email } }),
    prisma.verificationToken.create({
      data: {
        identifier: email,
        token: hashToken(token),
        expires: new Date(Date.now() + TOKEN_TTL_MS),
      },
    }),
  ]);

  const verifyUrl = new URL("/api/auth/verify-email", getAppUrl());
  verifyUrl.searchParams.set("token", token);
  await sendVerificationEmail(email, verifyUrl.toString());
}

/** Marks the email as verified and deletes the token. Each link works once. */
export async function verifyEmailToken(token: string): Promise<VerifyEmailResult> {
  const record = await prisma.verificationToken.findFirst({
    where: { token: hashToken(token) },
  });
  if (!record) {
    return "invalid";
  }

  if (record.expires < new Date()) {
    await prisma.verificationToken.deleteMany({ where: { identifier: record.identifier } });
    return "expired";
  }

  const [updated] = await prisma.$transaction([
    prisma.user.updateMany({
      where: { email: record.identifier },
      data: { emailVerified: new Date() },
    }),
    prisma.verificationToken.deleteMany({ where: { identifier: record.identifier } }),
  ]);
  return updated.count > 0 ? "verified" : "invalid";
}
