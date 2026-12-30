"use client";

import { KeyRound } from "lucide-react";
import { unstable_rethrow } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { toast } from "sonner";
import * as z from "zod";

import { changePassword } from "@/actions/profile";
import { FormAlert } from "@/components/auth/FormAlert";
import { FormField } from "@/components/auth/FormField";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { changePasswordSchema, type ChangePasswordInput } from "@/lib/validations/auth";

type FieldErrors = Partial<Record<keyof ChangePasswordInput, string[]>>;

export function ChangePasswordDialog() {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [error, setError] = useState<string | null>(null);

  function handleOpenChange(nextOpen: boolean) {
    setOpen(nextOpen);
    // The form unmounts on close, so only the messages need resetting.
    setFieldErrors({});
    setError(null);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = changePasswordSchema.safeParse(
      Object.fromEntries(new FormData(event.currentTarget)),
    );
    if (!parsed.success) {
      setFieldErrors(z.flattenError(parsed.error).fieldErrors);
      setError(null);
      return;
    }

    startTransition(async () => {
      try {
        // Redirects to `/sign-in` on success, so a result means it failed.
        const result = await changePassword(parsed.data);
        if (result?.rateLimited) {
          setFieldErrors({});
          setError(null);
          toast.error(result.error);
        } else if (result) {
          setFieldErrors(result.fieldErrors ?? {});
          setError(result.fieldErrors ? null : result.error);
        }
      } catch (error) {
        // The redirect on success arrives as an error too.
        unstable_rethrow(error);
        setFieldErrors({});
        setError(null);
        // The password may have changed if only the response was lost.
        toast.error(
          "Could not confirm the change. Check your connection and that you're still signed in.",
        );
      }
    });
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger render={<Button variant="outline" />}>
        <KeyRound />
        Change password
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Change password</DialogTitle>
          <DialogDescription>
            Enter your current password and choose a new one. You&apos;ll be signed out on all
            devices.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} noValidate className="grid gap-4">
          {error && <FormAlert message={error} />}
          <FormField
            name="currentPassword"
            label="Current password"
            type="password"
            autoComplete="current-password"
            errors={fieldErrors.currentPassword}
            required
          />
          <FormField
            name="password"
            label="New password"
            type="password"
            autoComplete="new-password"
            errors={fieldErrors.password}
            required
          />
          <FormField
            name="confirmPassword"
            label="Confirm new password"
            type="password"
            autoComplete="new-password"
            errors={fieldErrors.confirmPassword}
            required
          />
          <DialogFooter>
            <DialogClose render={<Button variant="outline" />} disabled={pending}>
              Cancel
            </DialogClose>
            <Button type="submit" disabled={pending}>
              {pending ? "Updating…" : "Update password"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
