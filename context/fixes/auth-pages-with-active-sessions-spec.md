# Auth pages with active sessions spec

## Overview

Pages under `(auth)` group are displayed briefly during an active session. In `src/app/(auth)/layout.tsx`, a React Suspense loads `src/components/auth/RedirectIfSignedIn.tsx` component, which checks if there is an active session using `await hasActiveSession()`.

## Requirements

The auth pages should only be displayed if there is no active session.

## References

- @context/project-overview.md
