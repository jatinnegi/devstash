import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface ProBadgeProps {
  className?: string;
}

export function ProBadge({ className }: ProBadgeProps) {
  return (
    <Badge
      variant="outline"
      className={cn(
        "h-4 rounded px-1 text-[10px] font-semibold tracking-wider text-muted-foreground uppercase",
        className,
      )}
    >
      Pro
    </Badge>
  );
}
