"use client";

import { useTransition } from "react";

import { Button } from "@/components/ui/button";

interface PageErrorProps {
  // From Next.js: fetches and renders the failed part of the page again.
  retry: () => void;
}

// The content of the `error.tsx` files. Shows no details, because they could be technical.
export function PageError({ retry }: PageErrorProps) {
  const [pending, startTransition] = useTransition();

  return (
    <div role="alert" className="flex flex-col items-center gap-4 text-center">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold tracking-tight">Something went wrong</h1>
        <p className="text-muted-foreground">
          This page couldn&apos;t be loaded. Check your connection and try again.
        </p>
      </div>
      <Button onClick={() => startTransition(() => retry())} disabled={pending}>
        {pending ? "Trying again…" : "Try again"}
      </Button>
    </div>
  );
}
