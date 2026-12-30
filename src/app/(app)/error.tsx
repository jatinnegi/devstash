"use client";

import { PageError } from "@/components/shared/PageError";

export default function AppError({ retry }: { retry: () => void }) {
  return (
    <div className="mx-auto max-w-6xl py-24">
      <PageError retry={retry} />
    </div>
  );
}
