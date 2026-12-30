"use client";

import { PageError } from "@/components/shared/PageError";

export default function AuthError({ retry }: { retry: () => void }) {
  return <PageError retry={retry} />;
}
