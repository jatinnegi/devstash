import "server-only";

import Stripe from "stripe";

import type { BillingPeriod } from "@/lib/validations/billing";

let stripe: Stripe | undefined;

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`${name} is not set`);
  }
  return value;
}

// No `apiVersion`: each SDK version is tied to the API version its types describe.
export function getStripe(): Stripe {
  stripe ??= new Stripe(requireEnv("STRIPE_SECRET_KEY"));
  return stripe;
}

export function getPriceId(period: BillingPeriod): string {
  return requireEnv(period === "yearly" ? "STRIPE_PRICE_YEARLY" : "STRIPE_PRICE_MONTHLY");
}

// Throws a StripeSignatureVerificationError if the request isn't from Stripe.
export function verifyWebhookEvent(body: string, signature: string): Stripe.Event {
  return getStripe().webhooks.constructEvent(body, signature, requireEnv("STRIPE_WEBHOOK_SECRET"));
}
