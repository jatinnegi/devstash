import type { BillingPeriod } from "@/lib/validations/billing";

export interface SubscriptionSummary {
  period: BillingPeriod;
  // The next payment, or the end of access if `isEnding`.
  periodEnd: string;
  // Set if the customer chose to switch to another period at `periodEnd`.
  nextPeriod: BillingPeriod | null;
  isEnding: boolean;
  paymentFailed: boolean;
}
