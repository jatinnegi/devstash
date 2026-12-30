"use client";

import { PageError } from "@/components/shared/PageError";

// For errors in the layouts of the route groups, such as the sidebar, which their own
// `error.tsx` doesn't catch.
export default function RootError({ retry }: { retry: () => void }) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-6">
      <PageError retry={retry} />
    </main>
  );
}
