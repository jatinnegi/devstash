import { GET_STARTED } from "@/components/marketing/links";

export type BillingPeriod = "monthly" | "yearly";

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
    prices: {
      monthly: { amount: "$8", per: "month", note: "Billed every month" },
      yearly: { amount: "$72", per: "year", note: "$6 a month, billed once a year" },
    },
    callToAction: "Get Pro",
    // Until Stripe billing exists.
    href: "/register",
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
