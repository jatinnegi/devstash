"use client";

import { useActionState } from "react";

import { requestPasswordReset } from "@/actions/auth";
import { FormAlert } from "@/components/auth/FormAlert";
import { FormField } from "@/components/auth/FormField";
import { withRateLimitToast } from "@/components/auth/with-rate-limit-toast";
import { Button } from "@/components/ui/button";

const requestResetAction = withRateLimitToast(requestPasswordReset);

export function ForgotPasswordForm() {
  const [state, formAction, pending] = useActionState(requestResetAction, undefined);

  if (state?.sent) {
    return (
      <FormAlert
        variant="info"
        message={`If an account exists for ${state.email}, we've sent a link to reset the password. It expires in 1 hour.`}
      />
    );
  }

  return (
    <form action={formAction} noValidate className="grid gap-4">
      <FormField
        name="email"
        label="Email"
        type="email"
        autoComplete="email"
        placeholder="you@example.com"
        defaultValue={state?.email}
        errors={state?.fieldErrors?.email}
        required
      />
      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? "Sending…" : "Send reset link"}
      </Button>
    </form>
  );
}
