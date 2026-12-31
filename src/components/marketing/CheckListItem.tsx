import { Check } from "lucide-react";
import type { ReactNode } from "react";

export function CheckListItem({ children }: { children: ReactNode }) {
  return (
    <li className="flex gap-3">
      <Check aria-hidden className="mt-0.75 size-4.5 shrink-0 text-brand-text" />
      <span>{children}</span>
    </li>
  );
}
