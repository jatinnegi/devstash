import { cn } from "@/lib/utils";

interface FormAlertProps {
  message: string;
  variant?: "error" | "info";
}

export function FormAlert({ message, variant = "error" }: FormAlertProps) {
  return (
    <p
      role={variant === "error" ? "alert" : "status"}
      className={cn(
        "rounded-lg border px-3 py-2 text-sm",
        variant === "error"
          ? "border-destructive/30 bg-destructive/10 text-destructive"
          : "border-border bg-muted text-foreground",
      )}
    >
      {message}
    </p>
  );
}
