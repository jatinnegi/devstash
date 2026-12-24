import Link from "next/link";

import { FormAlert } from "@/components/auth/FormAlert";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const MESSAGES = {
  expired: "This password reset link has expired.",
  invalid: "This password reset link is invalid or was already used.",
} as const;

interface ResetLinkErrorProps {
  status: keyof typeof MESSAGES;
}

export function ResetLinkError({ status }: ResetLinkErrorProps) {
  return (
    <div className="grid gap-4">
      <FormAlert message={MESSAGES[status]} />
      <Link href="/forgot-password" className={cn(buttonVariants({ variant: "outline" }), "w-full")}>
        Request a new link
      </Link>
    </div>
  );
}
