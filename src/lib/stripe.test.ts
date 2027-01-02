import Stripe from "stripe";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { verifyWebhookEvent } from "@/lib/stripe";

const SECRET = "whsec_test";
const BODY = JSON.stringify({ id: "evt_1", object: "event", type: "customer.subscription.updated" });
// Older than the 5 minutes Stripe's SDK allows, so a recorded request can't be sent again.
const TOO_OLD_SECONDS = 6 * 60;

function sign({ secret = SECRET, ageSeconds = 0 } = {}) {
  return Stripe.webhooks.generateTestHeaderString({
    payload: BODY,
    secret,
    timestamp: Math.floor(Date.now() / 1000) - ageSeconds,
  });
}

beforeEach(() => {
  vi.stubEnv("STRIPE_SECRET_KEY", "sk_test_123");
  vi.stubEnv("STRIPE_WEBHOOK_SECRET", SECRET);
});

describe("verifyWebhookEvent", () => {
  it("returns the event of a signed request", () => {
    expect(verifyWebhookEvent(BODY, sign())).toEqual(JSON.parse(BODY));
  });

  it.each([
    { name: "no signature", body: BODY, signature: () => "" },
    { name: "another secret", body: BODY, signature: () => sign({ secret: "whsec_other" }) },
    { name: "a changed body", body: BODY.replace("evt_1", "evt_2"), signature: () => sign() },
    { name: "an old timestamp", body: BODY, signature: () => sign({ ageSeconds: TOO_OLD_SECONDS }) },
  ])("rejects a request with $name", ({ body, signature }) => {
    expect(() => verifyWebhookEvent(body, signature())).toThrow(
      Stripe.errors.StripeSignatureVerificationError,
    );
  });

  it("reports a missing secret as a setup error, not as an invalid signature", () => {
    vi.stubEnv("STRIPE_WEBHOOK_SECRET", "");

    expect(() => verifyWebhookEvent(BODY, sign())).toThrow("STRIPE_WEBHOOK_SECRET is not set");
  });
});
