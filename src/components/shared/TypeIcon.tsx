import type { LucideProps } from "lucide-react";
import { createElement } from "react";

import { getItemTypeIcon } from "@/lib/item-types";

interface TypeIconProps extends LucideProps {
  icon: string;
}

// Resolves a stored Lucide icon name to its (module-level) component.
export function TypeIcon({ icon, ...props }: TypeIconProps) {
  return createElement(getItemTypeIcon(icon), props);
}
