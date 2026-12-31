"use client";

import { type ReactNode, useEffect, useRef } from "react";

import { startChaosAnimation } from "@/components/marketing/chaos-animation";

interface ChaosIconsProps {
  // Read by screen readers instead of the icons.
  label: string;
  // The icons at their starting positions, where they stay without JavaScript or with reduced motion.
  children: ReactNode;
}

export function ChaosIcons({ label, children }: ChaosIconsProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (ref.current) return startChaosAnimation(ref.current);
  }, []);

  return (
    <div
      ref={ref}
      role="img"
      aria-label={label}
      className="group/chaos relative min-h-80 overflow-hidden rounded-2xl border-[1.5px] border-dashed border-foreground/20 bg-muted lg:min-h-100 dark:bg-card/50"
    >
      {children}
    </div>
  );
}
