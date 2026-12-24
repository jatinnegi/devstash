"use client";

import { Eye, EyeOff } from "lucide-react";
import { useEffect, useState, type ComponentProps } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type PasswordInputProps = Omit<ComponentProps<typeof Input>, "type"> & { id: string };

// Password input with a show/hide toggle. Hidden by default.
export function PasswordInput({ id, className, ...inputProps }: PasswordInputProps) {
  const [revealed, setRevealed] = useState(false);

  // Hide again when the page is hidden or unmounted. Every successful submit
  // (sign-in, register, reset password) navigates away or swaps the form out, and
  // Next.js keeps visited routes mounted, so a revealed password would otherwise
  // still be visible when the user comes back.
  useEffect(() => () => setRevealed(false), []);

  const label = revealed ? "Hide password" : "Show password";
  const Icon = revealed ? EyeOff : Eye;

  return (
    <div className="relative">
      <Input
        id={id}
        type={revealed ? "text" : "password"}
        className={cn("pr-9 [&::-ms-reveal]:hidden", className)}
        {...inputProps}
      />
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        className="absolute top-0.5 right-0.5 text-muted-foreground hover:text-foreground"
        aria-label={label}
        aria-pressed={revealed}
        aria-controls={id}
        // Keep focus (and the cursor) in the input when clicking the toggle.
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => setRevealed((value) => !value)}
      >
        <Icon aria-hidden="true" />
      </Button>
    </div>
  );
}
