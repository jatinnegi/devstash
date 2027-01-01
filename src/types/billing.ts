import type { BillingPeriod } from "@/lib/validations/billing";

export interface SubscriptionSummary {
  period: BillingPeriod;
  // The next payment, or the end of access if `isEnding`.
  periodEnd: string;
  isEnding: boolean;
  paymentFailed: boolean;
}
