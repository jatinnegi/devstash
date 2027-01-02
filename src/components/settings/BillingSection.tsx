import { FormAlert } from "@/components/auth/FormAlert";
import { ManageBillingButton } from "@/components/settings/ManageBillingButton";
import { UpgradeButtons } from "@/components/settings/UpgradeButtons";
import { Card } from "@/components/ui/card";
import { getSubscriptionSummary } from "@/lib/billing";
import { getBillingAccount } from "@/lib/db/billing";
import { FREE_LIMITS } from "@/lib/plan";
import type { SubscriptionSummary } from "@/types/billing";

const DATE_FORMAT = new Intl.DateTimeFormat("en-US", { dateStyle: "long", timeZone: "UTC" });
const FREE_DESCRIPTION = `Up to ${FREE_LIMITS.items} items and ${FREE_LIMITS.collections} collections.`;
// Without a summary.
const PRO_DESCRIPTION = "Unlimited items and collections, and file and image uploads.";

// Null if Stripe can't be reached: the plan itself comes from the database.
async function loadSummary(subscriptionId: string): Promise<SubscriptionSummary | null> {
  try {
    return await getSubscriptionSummary(subscriptionId);
  } catch (error) {
    console.error("Loading the subscription failed", error);
    return null;
  }
}

function describeSubscription({ period, periodEnd, nextPeriod, isEnding }: SubscriptionSummary) {
  const date = DATE_FORMAT.format(new Date(periodEnd));
  if (isEnding) {
    return `Pro until ${date}, then Free.`;
  }
  return nextPeriod
    ? `Billed ${period}. Switches to ${nextPeriod} on ${date}.`
    : `Billed ${period}. Renews on ${date}.`;
}

interface BillingSectionProps {
  userId: string;
  // The user just came back from the checkout.
  checkoutDone: boolean;
}

export async function BillingSection({ userId, checkoutDone }: BillingSectionProps) {
  const { isPro, stripeCustomerId, stripeSubscriptionId } = await getBillingAccount(userId);
  const summary = isPro && stripeSubscriptionId ? await loadSummary(stripeSubscriptionId) : null;
  const proDescription = summary ? describeSubscription(summary) : PRO_DESCRIPTION;

  return (
    <div className="flex flex-col gap-3">
      {checkoutDone && (
        <FormAlert
          variant="info"
          message={
            isPro
              ? "Welcome to Pro! Everything is unlocked."
              : "Your payment is being processed. Reload this page in a moment."
          }
        />
      )}
      {summary?.paymentFailed && (
        <FormAlert message="Your last payment failed. Update your card to keep Pro." />
      )}
      <Card className="flex-row flex-wrap items-center justify-between gap-4 px-5">
        <div className="flex flex-col gap-1">
          <p className="font-medium">{isPro ? "Pro" : "Free"}</p>
          <p className="text-sm text-muted-foreground">
            {isPro ? proDescription : FREE_DESCRIPTION}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {!isPro && <UpgradeButtons />}
          {stripeCustomerId && <ManageBillingButton />}
        </div>
      </Card>
    </div>
  );
}
