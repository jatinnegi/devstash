import { useId, type ComponentProps, type ReactNode } from "react";

import { PasswordInput } from "@/components/auth/PasswordInput";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface FormFieldProps extends ComponentProps<typeof Input> {
  name: string;
  label: string;
  errors?: string[];
  /** Shown after the input (and its error), e.g. a "Forgot password?" link. */
  after?: ReactNode;
}

// Labelled input with its validation message, wired up for screen readers.
export function FormField({ name, label, errors, after, type, ...inputProps }: FormFieldProps) {
  // Unique ids: Next.js keeps previously visited routes mounted (hidden), so plain
  // `name`-based ids would collide between the sign-in and register forms.
  const id = useId();
  const errorId = `${id}-error`;
  const error = errors?.[0];
  const fieldProps = {
    id,
    name,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": error ? errorId : undefined,
    ...inputProps,
  };

  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>{label}</Label>
      {type === "password" ? (
        <PasswordInput {...fieldProps} />
      ) : (
        <Input type={type} {...fieldProps} />
      )}
      {error && (
        <p id={errorId} className="text-xs text-destructive">
          {error}
        </p>
      )}
      {after}
    </div>
  );
}
