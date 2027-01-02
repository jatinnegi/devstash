"use client";

import { openBillingPortal } from "@/actions/billing";
import { Button } from "@/components/ui/button";
import { useBillingRedirect } from "@/hooks/useBillingRedirect";

export function ManageBillingButton() {
  const { pending, open } = useBillingRedirect();

  return (
    <Button variant="outline" disabled={pending} onClick={() => open(openBillingPortal)}>
      {pending ? "Opening…" : "Manage billing"}
    </Button>
  );
}
