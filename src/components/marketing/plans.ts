import { GET_STARTED } from "@/components/marketing/links";
import type { BillingPeriod } from "@/lib/validations/billing";

interface PlanPrice {
  amount: string;
  // "month"; none if the price has no period.
  per?: string;
  note: string;
}

export interface Plan {
  name: string;
  prices: Record<BillingPeriod, PlanPrice>;
  callToAction: string;
  href: string;
  features: string[];
  isPopular: boolean;
}

const FREE_PRICE: PlanPrice = { amount: "$0", note: "For trying it out and small stashes" };

export const PRO_PRICES: Record<BillingPeriod, PlanPrice> = {
  monthly: { amount: "$8", per: "month", note: "Billed every month" },
  yearly: { amount: "$72", per: "year", note: "$6 a month, billed once a year" },
};

export const PLANS: Plan[] = [
  {
    name: "Free",
    prices: { monthly: FREE_PRICE, yearly: FREE_PRICE },
    callToAction: GET_STARTED.label,
    href: GET_STARTED.href,
    features: [
      "50 items",
      "3 collections",
      "Snippets, prompts, commands, notes and links",
      "Basic search",
    ],
    isPopular: false,
  },
  {
    name: "Pro",
    prices: PRO_PRICES,
    callToAction: "Get Pro",
    // Signed-out visitors go through sign-in first and then come back.
    href: "/settings",
    features: [
      "Unlimited items",
      "Unlimited collections",
      "File and image uploads",
      "AI tags, summaries, explanations and prompt optimizer",
      "Search in the full content",
      "Export as JSON or ZIP",
      "Priority support",
    ],
    isPopular: true,
  },
];
