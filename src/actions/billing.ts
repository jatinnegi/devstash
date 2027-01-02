"use server";

import { auth } from "@/auth";
import { createCheckoutUrl, createPortalUrl } from "@/lib/billing";
import { getBillingAccount } from "@/lib/db/billing";
import { billingPeriodSchema, type BillingPeriod } from "@/lib/validations/billing";

// `url` is a page on Stripe that the browser should open.
export type BillingUrlResult =
  | { success: true; data: { url: string } }
  | { success: false; error: string };

export async function startCheckout(period: BillingPeriod): Promise<BillingUrlResult> {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    return { success: false, error: "You're signed out. Sign in again to upgrade." };
  }

  const parsed = billingPeriodSchema.safeParse(period);
  if (!parsed.success) {
    return { success: false, error: "Choose monthly or yearly billing." };
  }

  try {
    return { success: true, data: { url: await createCheckoutUrl(userId, parsed.data) } };
  } catch (error) {
    console.error("Starting the checkout failed", error);
    return { success: false, error: "Could not open the checkout. Please try again." };
  }
}

export async function openBillingPortal(): Promise<BillingUrlResult> {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    return { success: false, error: "You're signed out. Sign in again to manage billing." };
  }

  try {
    const { stripeCustomerId } = await getBillingAccount(userId);
    if (!stripeCustomerId) {
      return { success: false, error: "This account has no billing details yet." };
    }
    return { success: true, data: { url: await createPortalUrl(stripeCustomerId) } };
  } catch (error) {
    console.error("Opening the billing portal failed", error);
    return { success: false, error: "Could not open the billing page. Please try again." };
  }
}
