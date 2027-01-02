import "server-only";

import type Stripe from "stripe";

import { getAppUrl } from "@/lib/auth-tokens";
import { getBillingAccount, saveStripeCustomerId, saveSubscription } from "@/lib/db/billing";
import { getPriceId, getStripe } from "@/lib/stripe";
import type { BillingPeriod } from "@/lib/validations/billing";
import type { SubscriptionSummary } from "@/types/billing";

// `past_due` keeps Pro while Stripe retries a failed renewal.
const PRO_STATUSES: readonly Stripe.Subscription.Status[] = ["active", "trialing", "past_due"];

// Leaves out canceled subscriptions. 100 is the most Stripe returns at once; the default is 10.
async function listSubscriptions(customerId: string): Promise<Stripe.Subscription[]> {
  const { data } = await getStripe().subscriptions.list({ customer: customerId, limit: 100 });
  return data;
}

// Reads the current state from Stripe instead of trusting an event, which can arrive late, twice
// or out of order. Safe to call at any time. Returns whether the customer has Pro.
export async function syncSubscription(customerId: string): Promise<boolean> {
  const subscriptions = await listSubscriptions(customerId);
  const subscription = subscriptions.find(({ status }) => PRO_STATUSES.includes(status));

  const saved = await saveSubscription(customerId, subscription?.id ?? null);
  if (!saved) {
    console.warn(`No user has the Stripe customer ${customerId}`);
  }
  return subscription !== undefined;
}

async function getOrCreateCustomerId(userId: string): Promise<string> {
  const { name, email, stripeCustomerId } = await getBillingAccount(userId);
  if (stripeCustomerId) {
    return stripeCustomerId;
  }
  const customer = await getStripe().customers.create(
    { name: name ?? undefined, email: email ?? undefined, metadata: { userId } },
    // Two clicks at the same moment get the same customer.
    { idempotencyKey: `create-customer-${userId}` },
  );
  // Saved before the checkout, so every webhook event finds its user.
  await saveStripeCustomerId(userId, customer.id);
  return customer.id;
}

export async function createPortalUrl(customerId: string): Promise<string> {
  const session = await getStripe().billingPortal.sessions.create({
    customer: customerId,
    return_url: `${getAppUrl()}/api/billing/return`,
  });
  return session.url;
}

export async function createCheckoutUrl(userId: string, period: BillingPeriod): Promise<string> {
  const customerId = await getOrCreateCustomerId(userId);
  // Someone who already subscribed, for example in another tab, must not pay twice.
  if (await syncSubscription(customerId)) {
    return createPortalUrl(customerId);
  }

  const session = await getStripe().checkout.sessions.create({
    mode: "subscription",
    customer: customerId,
    line_items: [{ price: getPriceId(period), quantity: 1 }],
    success_url: `${getAppUrl()}/api/billing/return?checkout=success`,
    cancel_url: `${getAppUrl()}/settings`,
  });
  if (!session.url) {
    throw new Error("Stripe returned a checkout session without a URL");
  }
  return session.url;
}

function getPeriod(price: Stripe.Price): BillingPeriod {
  return price.recurring?.interval === "year" ? "yearly" : "monthly";
}

// The portal schedules the switch from yearly to monthly for the end of the paid year.
function getNextPeriod(
  { schedule }: Stripe.Subscription,
  { price, current_period_end }: Stripe.SubscriptionItem,
): BillingPeriod | null {
  // Only an ID if it wasn't expanded.
  if (!schedule || typeof schedule === "string") {
    return null;
  }
  const nextPhase = schedule.phases.find(({ start_date }) => start_date >= current_period_end);
  const nextPrice = nextPhase?.items[0]?.price;
  if (!nextPrice || typeof nextPrice === "string" || nextPrice.deleted) {
    return null;
  }
  const nextPeriod = getPeriod(nextPrice);
  return nextPeriod === getPeriod(price) ? null : nextPeriod;
}

export async function getSubscriptionSummary(subscriptionId: string): Promise<SubscriptionSummary> {
  const subscription = await getStripe().subscriptions.retrieve(subscriptionId, {
    expand: ["schedule.phases.items.price"],
  });
  const [item] = subscription.items.data;
  // Set by both ways Stripe schedules a cancellation, unlike `cancel_at_period_end`.
  const endsAt = subscription.cancel_at;
  return {
    period: getPeriod(item.price),
    periodEnd: new Date((endsAt ?? item.current_period_end) * 1000).toISOString(),
    nextPeriod: getNextPeriod(subscription, item),
    isEnding: endsAt !== null,
    paymentFailed: subscription.status === "past_due",
  };
}

// Ends them immediately, without a refund.
export async function cancelSubscriptions(customerId: string): Promise<void> {
  for (const { id, status } of await listSubscriptions(customerId)) {
    // Already ended, so Stripe would refuse to cancel it.
    if (status !== "incomplete_expired") {
      await getStripe().subscriptions.cancel(id);
    }
  }
}

export async function deleteStripeCustomer(customerId: string): Promise<void> {
  await getStripe().customers.del(customerId);
}

export async function handleStripeEvent(event: Stripe.Event): Promise<void> {
  switch (event.type) {
    case "checkout.session.completed":
    case "customer.subscription.created":
    case "customer.subscription.updated":
    case "customer.subscription.deleted":
    case "customer.subscription.paused":
    case "customer.subscription.resumed": {
      const { customer } = event.data.object;
      const customerId = typeof customer === "string" ? customer : customer?.id;
      if (customerId) {
        await syncSubscription(customerId);
      }
    }
  }
}
