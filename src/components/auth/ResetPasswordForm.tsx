"use client";

import { useActionState, useState, type FormEvent } from "react";
import * as z from "zod";

import { resetPassword, type ResetPasswordState } from "@/actions/auth";
import { FormAlert } from "@/components/auth/FormAlert";
import { FormField } from "@/components/auth/FormField";
import { ResetLinkError } from "@/components/auth/ResetLinkError";
import { withRateLimitToast } from "@/components/auth/with-rate-limit-toast";
import { Button } from "@/components/ui/button";
import { newPasswordSchema } from "@/lib/validations/auth";

const resetPasswordAction = withRateLimitToast(resetPassword);

type FieldErrors = NonNullable<ResetPasswordState["fieldErrors"]>;

interface ResetPasswordFormProps {
  token: string;
}

export function ResetPasswordForm({ token }: ResetPasswordFormProps) {
  const [state, formAction, pending] = useActionState(resetPasswordAction, undefined);
  // Client-side errors, cleared on each submit; server errors come from `state`.
  const [clientErrors, setClientErrors] = useState<FieldErrors | null>(null);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    const parsed = newPasswordSchema.safeParse(
      Object.fromEntries(new FormData(event.currentTarget)),
    );
    if (!parsed.success) {
      event.preventDefault();
      setClientErrors(z.flattenError(parsed.error).fieldErrors);
      return;
    }
    setClientErrors(null);
  }

  if (state?.linkError) {
    return <ResetLinkError status={state.linkError} />;
  }

  const fieldErrors = clientErrors ?? state?.fieldErrors;

  return (
    <form action={formAction} onSubmit={handleSubmit} noValidate className="grid gap-4">
      {state?.error && <FormAlert message={state.error} />}
      <input type="hidden" name="token" value={token} />
      <FormField
        name="password"
        label="New password"
        type="password"
        autoComplete="new-password"
        errors={fieldErrors?.password}
        required
      />
      <FormField
        name="confirmPassword"
        label="Confirm new password"
        type="password"
        autoComplete="new-password"
        errors={fieldErrors?.confirmPassword}
        required
      />
      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? "Updating password…" : "Update password"}
      </Button>
    </form>
  );
}
