import "server-only";

import { prisma } from "@/lib/db";

export interface BillingAccount {
  name: string | null;
  email: string | null;
  isPro: boolean;
  stripeCustomerId: string | null;
  stripeSubscriptionId: string | null;
}

export async function getBillingAccount(userId: string): Promise<BillingAccount> {
  return prisma.user.findUniqueOrThrow({
    where: { id: userId },
    select: {
      name: true,
      email: true,
      isPro: true,
      stripeCustomerId: true,
      stripeSubscriptionId: true,
    },
  });
}

export async function saveStripeCustomerId(userId: string, customerId: string): Promise<void> {
  await prisma.user.update({ where: { id: userId }, data: { stripeCustomerId: customerId } });
}

// Finds the user by Stripe customer, because a webhook has no session. Null removes Pro.
// False if no user has this customer, for example after the account was deleted.
export async function saveSubscription(
  customerId: string,
  subscriptionId: string | null,
): Promise<boolean> {
  const { count } = await prisma.user.updateMany({
    where: { stripeCustomerId: customerId },
    data: { isPro: subscriptionId !== null, stripeSubscriptionId: subscriptionId },
  });
  return count > 0;
}
