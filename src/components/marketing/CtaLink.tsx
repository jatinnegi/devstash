import Link from "next/link";
import type { ComponentProps } from "react";

import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface CtaLinkProps extends ComponentProps<typeof Link> {
  variant?: "default" | "outline";
}

// A link that looks like a large button.
export function CtaLink({ variant, className, ...props }: CtaLinkProps) {
  return (
    <Link
      className={cn(buttonVariants({ variant, size: "lg" }), "h-12 px-6 text-base", className)}
      {...props}
    />
  );
}
