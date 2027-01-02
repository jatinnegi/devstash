import bcrypt from "bcryptjs";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { changePassword, deleteAccount } from "@/actions/profile";
import { signOut } from "@/auth";
import { cancelSubscriptions, deleteStripeCustomer } from "@/lib/billing";
import { prisma } from "@/lib/db";
import { getBillingAccount } from "@/lib/db/billing";
import { getCurrentUserId } from "@/lib/db/user";
import { deleteAllUserFiles } from "@/lib/r2";
import { checkRateLimit } from "@/lib/rate-limit";

vi.mock("@/auth", () => ({ signOut: vi.fn() }));
vi.mock("@/lib/db", () => ({
  prisma: {
    user: { findUnique: vi.fn(), update: vi.fn(), deleteMany: vi.fn() },
    verificationToken: { deleteMany: vi.fn() },
    $transaction: vi.fn(),
  },
}));
vi.mock("@/lib/billing", () => ({ cancelSubscriptions: vi.fn(), deleteStripeCustomer: vi.fn() }));
vi.mock("@/lib/db/billing", () => ({ getBillingAccount: vi.fn() }));
vi.mock("@/lib/db/user", () => ({ getCurrentUserId: vi.fn() }));
vi.mock("@/lib/rate-limit", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/rate-limit")>()),
  checkRateLimit: vi.fn(),
}));
vi.mock("@/lib/r2", () => ({ deleteAllUserFiles: vi.fn() }));
// Real hashing with 12 rounds is slow.
vi.mock("bcryptjs", () => ({ default: { compare: vi.fn(), hash: vi.fn() } }));

const USER_ID = "user-1";
const INPUT = {
  currentPassword: "old-password",
  password: "new-password",
  confirmPassword: "new-password",
};

function mockUser(user: { password: string | null }) {
  vi.mocked(prisma.user.findUnique).mockResolvedValue(user as never);
}

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.mocked(getCurrentUserId).mockResolvedValue(USER_ID);
  vi.mocked(checkRateLimit).mockResolvedValue({ success: true, remaining: 1, reset: 0 });
});

describe("changePassword", () => {
  beforeEach(() => {
    mockUser({ password: "old-hash" });
    vi.mocked(bcrypt.compare).mockResolvedValue(true as never);
    vi.mocked(bcrypt.hash).mockResolvedValue("new-hash" as never);
  });

  it("saves the new hash, ends all sessions and signs out", async () => {
    await changePassword(INPUT);

    expect(bcrypt.compare).toHaveBeenCalledWith("old-password", "old-hash");
    expect(bcrypt.hash).toHaveBeenCalledWith("new-password", 12);
    expect(prisma.user.update).toHaveBeenCalledWith({
      where: { id: USER_ID },
      data: { password: "new-hash", sessionVersion: { increment: 1 } },
    });
    expect(signOut).toHaveBeenCalledWith({ redirectTo: "/sign-in?reset=1" });
  });

  it("returns field errors for invalid input without reading the user", async () => {
    const result = await changePassword({ ...INPUT, confirmPassword: "other" });

    expect(result).toMatchObject({
      success: false,
      fieldErrors: { confirmPassword: ["Passwords do not match"] },
    });
    expect(prisma.user.findUnique).not.toHaveBeenCalled();
  });

  it("stops at the rate limit before checking the password", async () => {
    vi.mocked(checkRateLimit).mockResolvedValue({ success: false, remaining: 0, reset: 0 });

    expect(await changePassword(INPUT)).toMatchObject({ success: false, rateLimited: true });
    expect(checkRateLimit).toHaveBeenCalledWith("changePassword", { account: USER_ID });
    expect(bcrypt.compare).not.toHaveBeenCalled();
  });

  it("rejects a wrong current password", async () => {
    vi.mocked(bcrypt.compare).mockResolvedValue(false as never);

    expect(await changePassword(INPUT)).toMatchObject({
      success: false,
      fieldErrors: { currentPassword: ["Current password is incorrect"] },
    });
    expect(prisma.user.update).not.toHaveBeenCalled();
    expect(signOut).not.toHaveBeenCalled();
  });

  it("rejects an account without a password", async () => {
    mockUser({ password: null });

    expect(await changePassword(INPUT)).toEqual({
      success: false,
      error: "This account doesn't use a password.",
    });
    expect(prisma.user.update).not.toHaveBeenCalled();
  });

  it("stays signed in when the update fails", async () => {
    vi.mocked(prisma.user.update).mockRejectedValue(new Error("database down"));

    expect(await changePassword(INPUT)).toEqual({
      success: false,
      error: "Could not update the password. Please try again.",
    });
    expect(signOut).not.toHaveBeenCalled();
  });
});

describe("deleteAccount", () => {
  const CUSTOMER_ID = "cus_1";
  const FAILED = {
    success: false,
    error: "Could not delete the account. Please try again.",
  };

  function mockAccount(stripeCustomerId: string | null) {
    vi.mocked(getBillingAccount).mockResolvedValue({
      name: "Demo",
      email: "demo@devstash.io",
      isPro: stripeCustomerId !== null,
      stripeCustomerId,
      stripeSubscriptionId: null,
    });
  }

  beforeEach(() => {
    mockAccount(null);
  });

  it("deletes only the signed-in user and their pending links, then signs out", async () => {
    await deleteAccount();

    expect(prisma.verificationToken.deleteMany).toHaveBeenCalledWith({
      where: { identifier: { in: ["demo@devstash.io", "password-reset:demo@devstash.io"] } },
    });
    expect(prisma.user.deleteMany).toHaveBeenCalledWith({ where: { id: USER_ID } });
    expect(prisma.$transaction).toHaveBeenCalledOnce();
    expect(signOut).toHaveBeenCalledWith({ redirectTo: "/sign-in?deleted=1" });
  });

  it("deletes the user's files after the account", async () => {
    await deleteAccount();

    expect(deleteAllUserFiles).toHaveBeenCalledExactlyOnceWith(USER_ID);
    expect(deleteAllUserFiles).toHaveBeenCalledAfter(vi.mocked(prisma.$transaction));
  });

  it("still signs out when only the files can't be deleted", async () => {
    vi.mocked(deleteAllUserFiles).mockRejectedValue(new Error("storage down"));

    expect(await deleteAccount()).toBeUndefined();
    expect(console.error).toHaveBeenCalled();
    expect(signOut).toHaveBeenCalledWith({ redirectTo: "/sign-in?deleted=1" });
  });

  it("stays signed in and keeps the files when the delete fails", async () => {
    vi.mocked(prisma.$transaction).mockRejectedValue(new Error("database down"));

    expect(await deleteAccount()).toEqual(FAILED);
    expect(deleteAllUserFiles).not.toHaveBeenCalled();
    expect(signOut).not.toHaveBeenCalled();
  });

  it("doesn't call Stripe for a user without a customer", async () => {
    await deleteAccount();

    expect(getBillingAccount).toHaveBeenCalledExactlyOnceWith(USER_ID);
    expect(cancelSubscriptions).not.toHaveBeenCalled();
    expect(deleteStripeCustomer).not.toHaveBeenCalled();
  });

  it("cancels the subscription before deleting the account, and the customer after it", async () => {
    mockAccount(CUSTOMER_ID);

    await deleteAccount();

    expect(cancelSubscriptions).toHaveBeenCalledExactlyOnceWith(CUSTOMER_ID);
    expect(cancelSubscriptions).toHaveBeenCalledBefore(vi.mocked(prisma.$transaction));
    expect(deleteStripeCustomer).toHaveBeenCalledExactlyOnceWith(CUSTOMER_ID);
    expect(deleteStripeCustomer).toHaveBeenCalledAfter(vi.mocked(prisma.$transaction));
  });

  it("keeps the account when the subscription can't be canceled", async () => {
    mockAccount(CUSTOMER_ID);
    vi.mocked(cancelSubscriptions).mockRejectedValue(new Error("Stripe unreachable"));

    expect(await deleteAccount()).toEqual(FAILED);
    expect(prisma.$transaction).not.toHaveBeenCalled();
    expect(deleteAllUserFiles).not.toHaveBeenCalled();
    expect(deleteStripeCustomer).not.toHaveBeenCalled();
    expect(signOut).not.toHaveBeenCalled();
  });

  it("still signs out when only the Stripe customer can't be deleted", async () => {
    mockAccount(CUSTOMER_ID);
    vi.mocked(deleteStripeCustomer).mockRejectedValue(new Error("Stripe unreachable"));

    expect(await deleteAccount()).toBeUndefined();
    expect(console.error).toHaveBeenCalled();
    expect(signOut).toHaveBeenCalledWith({ redirectTo: "/sign-in?deleted=1" });
  });
});
