import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

interface SectionHeaderProps {
  // For the `aria-labelledby` of the section.
  id: string;
  title: ReactNode;
  lead?: string;
  className?: string;
}

export function SectionHeader({ id, title, lead, className }: SectionHeaderProps) {
  return (
    <div className={cn("grid gap-4", className)}>
      <h2
        id={id}
        className="text-[clamp(1.875rem,3.6vw,2.75rem)] leading-[1.1] font-semibold tracking-[-0.035em] text-balance"
      >
        {title}
      </h2>
      {lead && <Lead>{lead}</Lead>}
    </div>
  );
}

// The larger gray text below a heading.
export function Lead({ children }: { children: ReactNode }) {
  return (
    <p className="max-w-xl text-lg leading-relaxed text-pretty text-muted-foreground">{children}</p>
  );
}
