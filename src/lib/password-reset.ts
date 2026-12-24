import "server-only";

import bcrypt from "bcryptjs";

import { createLinkToken, getAppUrl, hashToken, PASSWORD_RESET_PREFIX } from "@/lib/auth-tokens";
import { prisma } from "@/lib/db";
import { sendPasswordResetEmail } from "@/lib/email";

const TOKEN_TTL_MS = 60 * 60 * 1000;
const BCRYPT_ROUNDS = 12;
// The Neon adapter opens a WebSocket per transaction, which can take several seconds;
// Prisma's defaults (2s to start, 5s to finish) fail intermittently.
const TRANSACTION_OPTIONS = { maxWait: 10_000, timeout: 20_000 };

export type ResetTokenStatus = "valid" | "expired" | "invalid";
export type ResetPasswordResult = "reset" | "expired" | "invalid";

function resetIdentifier(email: string) {
  return `${PASSWORD_RESET_PREFIX}${email}`;
}

function findResetToken(token: string) {
  return prisma.verificationToken.findFirst({
    where: { token: hashToken(token), identifier: { startsWith: PASSWORD_RESET_PREFIX } },
  });
}

/**
 * Emails a reset link if the email belongs to an email/password account, replacing any
 * earlier link. Unknown and OAuth-only emails are silently skipped.
 */
export async function sendPasswordReset(email: string) {
  const user = await prisma.user.findUnique({ where: { email }, select: { password: true } });
  if (!user?.password) {
    return;
  }

  const token = createLinkToken();
  const identifier = resetIdentifier(email);
  await prisma.$transaction([
    prisma.verificationToken.deleteMany({ where: { identifier } }),
    prisma.verificationToken.create({
      data: { identifier, token: hashToken(token), expires: new Date(Date.now() + TOKEN_TTL_MS) },
    }),
  ], TRANSACTION_OPTIONS);

  const resetUrl = new URL("/reset-password", getAppUrl());
  resetUrl.searchParams.set("token", token);
  await sendPasswordResetEmail(email, resetUrl.toString());
}

/** Read-only check so the reset page can show an expired or invalid link before the form. */
export async function getResetTokenStatus(token: string): Promise<ResetTokenStatus> {
  const record = await findResetToken(token);
  if (!record) {
    return "invalid";
  }
  return record.expires < new Date() ? "expired" : "valid";
}

/**
 * Sets the new password and deletes the token, so each link works once. The user proved
 * access to the inbox, so an unverified email is marked verified too. Ends all sessions.
 */
export async function resetPasswordWithToken(
  token: string,
  password: string,
): Promise<ResetPasswordResult> {
  const record = await findResetToken(token);
  if (!record) {
    return "invalid";
  }
  if (record.expires < new Date()) {
    await prisma.verificationToken.deleteMany({ where: { identifier: record.identifier } });
    return "expired";
  }

  const email = record.identifier.slice(PASSWORD_RESET_PREFIX.length);
  const hashedPassword = await bcrypt.hash(password, BCRYPT_ROUNDS);

  const [updated] = await prisma.$transaction([
    // `password: { not: null }` keeps OAuth-only accounts out, even if a token somehow exists.
    prisma.user.updateMany({
      where: { email, password: { not: null } },
      data: { password: hashedPassword, sessionVersion: { increment: 1 } },
    }),
    prisma.user.updateMany({
      where: { email, password: { not: null }, emailVerified: null },
      data: { emailVerified: new Date() },
    }),
    prisma.verificationToken.deleteMany({ where: { identifier: record.identifier } }),
  ], TRANSACTION_OPTIONS);
  return updated.count > 0 ? "reset" : "invalid";
}
