import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

// Centers the content of a section, up to 1200px wide.
export function Container({ className, ...props }: ComponentProps<"div">) {
  return <div className={cn("mx-auto w-full max-w-310 px-5", className)} {...props} />;
}
