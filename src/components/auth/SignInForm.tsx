"use client";

import Link from "next/link";
import { useActionState } from "react";

import { signInWithCredentials } from "@/actions/auth";
import { FormAlert } from "@/components/auth/FormAlert";
import { FormField } from "@/components/auth/FormField";
import { ResendVerificationButton } from "@/components/auth/ResendVerificationButton";
import { withRateLimitToast } from "@/components/auth/with-rate-limit-toast";
import { Button } from "@/components/ui/button";

const signInAction = withRateLimitToast(signInWithCredentials);

interface SignInFormProps {
  callbackUrl?: string;
}

export function SignInForm({ callbackUrl }: SignInFormProps) {
  const [state, formAction, pending] = useActionState(signInAction, undefined);

  return (
    <form action={formAction} noValidate className="grid gap-4">
      {state?.error && <FormAlert message={state.error} />}
      {state?.unverified && state.email && (
        <ResendVerificationButton email={state.email} />
      )}
      {callbackUrl && (
        <input type="hidden" name="callbackUrl" value={callbackUrl} />
      )}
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
      <FormField
        name="password"
        label="Password"
        type="password"
        autoComplete="current-password"
        after={
          <Link
            href="/forgot-password"
            className="justify-self-end text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
          >
            Forgot password?
          </Link>
        }
        errors={state?.fieldErrors?.password}
        required
      />
      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? "Signing in…" : "Sign in"}
      </Button>
    </form>
  );
}
