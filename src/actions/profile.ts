"use server";

import bcrypt from "bcryptjs";
import * as z from "zod";

import { signOut } from "@/auth";
import { PASSWORD_RESET_PREFIX } from "@/lib/auth-tokens";
import { cancelSubscriptions, deleteStripeCustomer } from "@/lib/billing";
import { prisma } from "@/lib/db";
import { getBillingAccount } from "@/lib/db/billing";
import { getCurrentUserId } from "@/lib/db/user";
import { deleteAllUserFiles } from "@/lib/r2";
import { checkRateLimit, getRateLimitMessage, getRetryAfterSeconds } from "@/lib/rate-limit";
import { changePasswordSchema, type ChangePasswordInput } from "@/lib/validations/auth";

const BCRYPT_ROUNDS = 12;
// The Neon adapter opens a WebSocket per transaction, which can take several seconds.
const TRANSACTION_OPTIONS = { maxWait: 10_000, timeout: 20_000 };

type ChangePasswordFieldErrors = Partial<Record<keyof ChangePasswordInput, string[]>>;

export type ChangePasswordResult = {
  success: false;
  error: string;
  fieldErrors?: ChangePasswordFieldErrors;
  rateLimited?: boolean;
};

export type DeleteAccountResult = { success: false; error: string };

// Ends every session of the user, including this one, then redirects to sign in with the
// new password. Only returns on failure.
export async function changePassword(
  input: ChangePasswordInput,
): Promise<ChangePasswordResult | undefined> {
  const parsed = changePasswordSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: "Check the highlighted fields.",
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
    };
  }

  const userId = await getCurrentUserId();
  const limit = await checkRateLimit("changePassword", { account: userId });
  if (!limit.success) {
    return {
      success: false,
      error: getRateLimitMessage(getRetryAfterSeconds(limit.reset)),
      rateLimited: true,
    };
  }

  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { password: true },
    });
    // GitHub-only accounts have no password to change.
    if (!user?.password) {
      return { success: false, error: "This account doesn't use a password." };
    }

    const isValid = await bcrypt.compare(parsed.data.currentPassword, user.password);
    if (!isValid) {
      return {
        success: false,
        error: "Current password is incorrect.",
        fieldErrors: { currentPassword: ["Current password is incorrect"] },
      };
    }

    const hashedPassword = await bcrypt.hash(parsed.data.password, BCRYPT_ROUNDS);
    await prisma.user.update({
      where: { id: userId },
      data: { password: hashedPassword, sessionVersion: { increment: 1 } },
    });
  } catch (error) {
    console.error("Changing the password failed", error);
    return { success: false, error: "Could not update the password. Please try again." };
  }

  // Throws a Next.js redirect, so it must stay outside the try/catch.
  await signOut({ redirectTo: "/sign-in?reset=1" });
}

// Cancels the subscription, deletes the user with all their content (cascades in the schema), any
// pending verification or reset links, their files in R2 and the Stripe customer, then signs out.
// Only returns on failure.
export async function deleteAccount(): Promise<DeleteAccountResult | undefined> {
  const userId = await getCurrentUserId();
  let stripeCustomerId: string | null;
  try {
    const account = await getBillingAccount(userId);
    stripeCustomerId = account.stripeCustomerId;
    // First, and the account stays if it fails: nobody may keep paying for a deleted account.
    if (stripeCustomerId) {
      await cancelSubscriptions(stripeCustomerId);
    }

    const { email } = account;
    const identifiers = email ? [email, `${PASSWORD_RESET_PREFIX}${email}`] : [];

    await prisma.$transaction(
      [
        prisma.verificationToken.deleteMany({ where: { identifier: { in: identifiers } } }),
        prisma.user.deleteMany({ where: { id: userId } }),
      ],
      TRANSACTION_OPTIONS,
    );
  } catch (error) {
    console.error("Deleting the account failed", error);
    return { success: false, error: "Could not delete the account. Please try again." };
  }

  // After the account, so a failed deletion never leaves items without their files.
  try {
    await deleteAllUserFiles(userId);
  } catch (error) {
    // The account is gone, so the files have to be removed by hand (all start with the user ID).
    console.error(`Deleting the files of the deleted user ${userId} failed`, error);
  }

  // Removes the name and email Stripe still has. Nothing is billed anymore if this fails.
  if (stripeCustomerId) {
    try {
      await deleteStripeCustomer(stripeCustomerId);
    } catch (error) {
      console.error(`Deleting the Stripe customer ${stripeCustomerId} failed`, error);
    }
  }

  // Throws a Next.js redirect, so it must stay outside the try/catch.
  await signOut({ redirectTo: "/sign-in?deleted=1" });
}
