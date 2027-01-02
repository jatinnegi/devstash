import { NextResponse } from "next/server";
import Stripe from "stripe";

import { handleStripeEvent } from "@/lib/billing";
import { verifyWebhookEvent } from "@/lib/stripe";

// Called by Stripe, so there is no session: the signature proves who sent the request.
export async function POST(request: Request) {
  const signature = request.headers.get("stripe-signature") ?? "";
  // The signature covers the exact text, so it must not be parsed first.
  const body = await request.text();

  try {
    await handleStripeEvent(verifyWebhookEvent(body, signature));
    return NextResponse.json({ received: true });
  } catch (error) {
    if (error instanceof Stripe.errors.StripeSignatureVerificationError) {
      return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
    }
    // Not a 2xx, so Stripe sends the event again later.
    console.error("Handling the Stripe event failed", error);
    return NextResponse.json({ error: "Handling the event failed" }, { status: 500 });
  }
}
