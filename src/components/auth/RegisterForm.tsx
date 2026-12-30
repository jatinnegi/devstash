"use client";

import { useRouter } from "next/navigation";
import { useLayoutEffect, useRef, useState, type FormEvent } from "react";
import { toast } from "sonner";
import * as z from "zod";

import { CheckEmailNotice } from "@/components/auth/CheckEmailNotice";
import { FormAlert } from "@/components/auth/FormAlert";
import { FormField } from "@/components/auth/FormField";
import { Button } from "@/components/ui/button";
import { registerSchema, type RegisterInput } from "@/lib/validations/auth";

type FieldErrors = Partial<Record<keyof RegisterInput, string[]>>;

interface RegisterResponse {
  success: boolean;
  data?: { verificationRequired: boolean; emailSent: boolean };
  error?: string;
}

interface Registered {
  email: string;
  emailSent: boolean;
}

const EMAIL_TAKEN_STATUS = 409;
const RATE_LIMITED_STATUS = 429;

export function RegisterForm() {
  const router = useRouter();
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [registered, setRegistered] = useState<Registered | null>(null);
  const isOnPage = useRef(false);

  // False once the user has left, even if the request is still running.
  useLayoutEffect(() => {
    isOnPage.current = true;
    return () => {
      isOnPage.current = false;
    };
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const parsed = registerSchema.safeParse(
      Object.fromEntries(new FormData(event.currentTarget)),
    );
    if (!parsed.success) {
      setFieldErrors(z.flattenError(parsed.error).fieldErrors);
      return;
    }
    setFieldErrors({});
    setPending(true);

    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const body = (await response.json().catch(() => null)) as RegisterResponse | null;
      if (response.ok && body?.data?.verificationRequired === false) {
        toast.success("Account created", { description: "Sign in to continue." });
        // Don't pull the user away from a page they opened in the meantime.
        if (isOnPage.current) {
          router.push("/sign-in");
        }
        return;
      }
      if (response.ok) {
        setRegistered({ email: parsed.data.email, emailSent: body?.data?.emailSent ?? true });
        return;
      }

      const message = body?.error ?? "Something went wrong. Please try again.";
      if (response.status === EMAIL_TAKEN_STATUS) {
        setFieldErrors({ email: [message] });
      } else if (response.status === RATE_LIMITED_STATUS) {
        toast.error(message);
      } else {
        setError(message);
      }
    } catch {
      setError("Could not reach the server. Check your connection and try again.");
    }
    setPending(false);
  }

  if (registered) {
    return <CheckEmailNotice email={registered.email} emailSent={registered.emailSent} />;
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="grid gap-4">
      {error && <FormAlert message={error} />}
      <FormField
        name="name"
        label="Name"
        autoComplete="name"
        placeholder="Ada Lovelace"
        errors={fieldErrors.name}
        required
      />
      <FormField
        name="email"
        label="Email"
        type="email"
        autoComplete="email"
        placeholder="you@example.com"
        errors={fieldErrors.email}
        required
      />
      <FormField
        name="password"
        label="Password"
        type="password"
        autoComplete="new-password"
        errors={fieldErrors.password}
        required
      />
      <FormField
        name="confirmPassword"
        label="Confirm password"
        type="password"
        autoComplete="new-password"
        errors={fieldErrors.confirmPassword}
        required
      />
      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? "Creating account…" : "Create account"}
      </Button>
    </form>
  );
}
