"use client";

import { Fragment, useLayoutEffect, useState, type ReactNode } from "react";

// Recreates its children when the page is left, so a form is fresh on the next visit.
// Next.js keeps visited pages mounted but hidden, which would otherwise keep typed values,
// errors and success messages. Hiding a page runs its effect cleanups.
export function ResetOnLeave({ children }: { children: ReactNode }) {
  const [visit, setVisit] = useState(0);

  useLayoutEffect(() => () => setVisit((value) => value + 1), []);

  return <Fragment key={visit}>{children}</Fragment>;
}
