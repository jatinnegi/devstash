"use client";

import { useState } from "react";

import { PlanCard } from "@/components/marketing/PlanCard";
import { PLANS } from "@/components/marketing/plans";
import { Reveal } from "@/components/marketing/Reveal";
import { SectionHeader } from "@/components/marketing/SectionHeader";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import type { BillingPeriod } from "@/lib/validations/billing";

const BILLING_OPTIONS: { value: BillingPeriod; label: string; saving?: string }[] = [
  { value: "monthly", label: "Monthly" },
  { value: "yearly", label: "Yearly", saving: "Save 25%" },
];

// The header is part of it, because the toggle sits next to the title.
export function PricingPlans({ titleId }: { titleId: string }) {
  const [billing, setBilling] = useState<BillingPeriod>("monthly");

  return (
    <>
      <Reveal className="grid items-end gap-4 md:grid-cols-[minmax(0,1fr)_auto]">
        <SectionHeader id={titleId} title="Start Free, Upgrade When You Outgrow It" />
        <BillingToggle value={billing} onChange={setBilling} />
      </Reveal>
      <div className="mt-[clamp(2rem,4vw,3.25rem)] grid grid-cols-[minmax(0,1fr)] gap-5 min-[42rem]:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)]">
        {PLANS.map((plan) => (
          <Reveal key={plan.name}>
            <PlanCard plan={plan} billing={billing} />
          </Reveal>
        ))}
      </div>
    </>
  );
}

interface BillingToggleProps {
  value: BillingPeriod;
  onChange: (value: BillingPeriod) => void;
}

function BillingToggle({ value, onChange }: BillingToggleProps) {
  return (
    <ToggleGroup
      aria-label="Billing period"
      spacing={1}
      value={[value]}
      onValueChange={([selected]) => {
        // Empty when the selected period is clicked again: one is always selected.
        const option = BILLING_OPTIONS.find(({ value }) => value === selected);
        if (option) onChange(option.value);
      }}
      className="rounded-xl border bg-muted p-1 dark:bg-card/50"
    >
      {BILLING_OPTIONS.map(({ value: option, label, saving }) => (
        <ToggleGroupItem
          key={option}
          value={option}
          className="h-10 gap-2 px-4.5 text-base text-muted-foreground aria-pressed:bg-background aria-pressed:text-foreground aria-pressed:shadow-sm dark:aria-pressed:bg-secondary"
        >
          {label}
          {saving && (
            <span className="text-[0.8125rem] text-emerald-700 dark:text-emerald-400">{saving}</span>
          )}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
