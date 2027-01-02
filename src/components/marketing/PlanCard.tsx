import { CheckListItem } from "@/components/marketing/CheckListItem";
import { CtaLink } from "@/components/marketing/CtaLink";
import type { Plan } from "@/components/marketing/plans";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { BillingPeriod } from "@/lib/validations/billing";

interface PlanCardProps {
  plan: Plan;
  billing: BillingPeriod;
}

export function PlanCard({ plan, billing }: PlanCardProps) {
  const { name, prices, callToAction, href, features, isPopular } = plan;
  const { amount, per, note } = prices[billing];

  return (
    <Card
      className={cn(
        "h-full gap-0 rounded-3xl p-[clamp(1.5rem,3vw,2.25rem)] text-base",
        isPopular && "bg-[color-mix(in_oklab,var(--brand)_9%,var(--card))] ring-2 ring-brand",
      )}
    >
      <div className="flex items-start justify-between gap-4">
        <h3 className="text-[1.375rem] leading-snug font-semibold tracking-tight">{name}</h3>
        {isPopular && (
          <Badge className="h-6.5 bg-brand px-3 text-[0.8125rem] font-semibold text-brand-foreground">
            Most Popular
          </Badge>
        )}
      </div>
      <p className="mt-4 text-muted-foreground">
        <strong className="text-[3.5rem] leading-none font-semibold tracking-[-0.05em] text-foreground">
          {amount}
        </strong>
        {per && ` / ${per}`}
      </p>
      <p className="mt-2 mb-6 text-muted-foreground">{note}</p>
      <CtaLink href={href} variant={isPopular ? "default" : "outline"} className="w-full">
        {callToAction}
      </CtaLink>
      <ul className={cn("mt-7 grid gap-x-6 gap-y-3", isPopular && "min-[34rem]:grid-cols-2")}>
        {features.map((feature) => (
          <CheckListItem key={feature}>{feature}</CheckListItem>
        ))}
      </ul>
    </Card>
  );
}
