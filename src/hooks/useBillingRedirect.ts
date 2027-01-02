"use client";

import { useTransition } from "react";
import { toast } from "sonner";

import type { BillingUrlResult } from "@/actions/billing";

// Opens the Stripe page an action returns.
export function useBillingRedirect() {
  const [pending, startTransition] = useTransition();

  function open(getUrl: () => Promise<BillingUrlResult>) {
    startTransition(async () => {
      try {
        const result = await getUrl();
        if (result.success) {
          window.location.assign(result.data.url);
        } else {
          toast.error(result.error);
        }
      } catch {
        toast.error("Could not reach the server. Check your connection and try again.");
      }
    });
  }

  return { pending, open };
}
