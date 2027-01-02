"use client";

import { startCheckout } from "@/actions/billing";
import { PRO_PRICES } from "@/components/marketing/plans";
import { Button } from "@/components/ui/button";
import { useBillingRedirect } from "@/hooks/useBillingRedirect";

export function UpgradeButtons() {
  const { pending, open } = useBillingRedirect();

  return (
    <div className="flex flex-wrap gap-2">
      <Button disabled={pending} onClick={() => open(() => startCheckout("yearly"))}>
        Yearly, {PRO_PRICES.yearly.amount}
      </Button>
      <Button
        variant="outline"
        disabled={pending}
        onClick={() => open(() => startCheckout("monthly"))}
      >
        Monthly, {PRO_PRICES.monthly.amount}
      </Button>
    </div>
  );
}
