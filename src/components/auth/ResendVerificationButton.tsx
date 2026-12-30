"use client";

import { useTransition } from "react";
import { toast } from "sonner";

import { resendVerificationEmail } from "@/actions/auth";
import { Button } from "@/components/ui/button";

interface ResendVerificationButtonProps {
  email: string;
}

export function ResendVerificationButton({ email }: ResendVerificationButtonProps) {
  const [pending, startTransition] = useTransition();

  function handleClick() {
    startTransition(async () => {
      try {
        const result = await resendVerificationEmail(email);
        if (result.success && result.data.alreadyVerified) {
          toast.info("Your email is already verified", { description: "You can sign in now." });
        } else if (result.success) {
          toast.success("Verification email sent", { description: `Check ${email} for the link.` });
        } else {
          toast.error(result.error);
        }
      } catch {
        toast.error("Could not reach the server. Check your connection and try again.");
      }
    });
  }

  return (
    <Button type="button" variant="outline" className="w-full" disabled={pending} onClick={handleClick}>
      {pending ? "Sending…" : "Resend verification email"}
    </Button>
  );
}
