import { type NextRequest, NextResponse } from "next/server";

import { auth } from "@/auth";
import { getAppUrl } from "@/lib/auth-tokens";
import { syncSubscription } from "@/lib/billing";
import { getBillingAccount } from "@/lib/db/billing";

// Stripe sends the user here after the checkout and the customer portal. Updates the plan before
// the settings page loads, because the webhook may not have arrived yet.
export async function GET(request: NextRequest) {
  const checkoutDone = request.nextUrl.searchParams.get("checkout") === "success";
  const settingsUrl = `${getAppUrl()}/settings${checkoutDone ? "?checkout=success" : ""}`;

  try {
    const session = await auth();
    if (session?.user?.id) {
      const { stripeCustomerId } = await getBillingAccount(session.user.id);
      if (stripeCustomerId) {
        await syncSubscription(stripeCustomerId);
      }
    }
  } catch (error) {
    // The webhook will still update the plan.
    console.error("Updating the plan after returning from Stripe failed", error);
  }
  return NextResponse.redirect(settingsUrl);
}
