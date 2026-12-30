import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { FormAlert } from "@/components/auth/FormAlert";
import { GitHubSignInButton } from "@/components/auth/GitHubSignInButton";
import { ResetOnLeave } from "@/components/auth/ResetOnLeave";
import { SignInForm } from "@/components/auth/SignInForm";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = { title: "Sign in · DevStash" };

// Errors Auth.js appends as `?error=` when it redirects back to the sign-in page.
const AUTH_ERROR_MESSAGES: Record<string, string> = {
  OAuthAccountNotLinked:
    "This email is already registered with a different sign-in method.",
  AccessDenied: "Access was denied. Please try again.",
  // Set by `/api/auth/verify-email`.
  VerificationLinkExpired:
    "This verification link has expired. Sign in to get a new one.",
  VerificationLinkInvalid:
    "This verification link is invalid or was already used. Sign in to get a new one.",
};
const DEFAULT_AUTH_ERROR = "Sign in failed. Please try again.";

function firstParam(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

async function SignInOptions({ searchParams }: Pick<PageProps<"/sign-in">, "searchParams">) {
  const params = await searchParams;
  const callbackUrl = firstParam(params.callbackUrl);
  const error = firstParam(params.error);
  const verified = firstParam(params.verified) === "1";
  const passwordReset = firstParam(params.reset) === "1";
  const accountDeleted = firstParam(params.deleted) === "1";

  return (
    <div className="grid gap-4">
      {accountDeleted && <FormAlert variant="info" message="Your account has been deleted." />}
      {verified && <FormAlert variant="info" message="Email verified. You can now sign in." />}
      {passwordReset && (
        <FormAlert variant="info" message="Password updated. Sign in with your new password." />
      )}
      {error && <FormAlert message={AUTH_ERROR_MESSAGES[error] ?? DEFAULT_AUTH_ERROR} />}
      <GitHubSignInButton callbackUrl={callbackUrl} />
      <div className="flex items-center gap-3 text-xs text-muted-foreground">
        <Separator className="flex-1" />
        or
        <Separator className="flex-1" />
      </div>
      <ResetOnLeave>
        <SignInForm callbackUrl={callbackUrl} />
      </ResetOnLeave>
    </div>
  );
}

function SignInOptionsSkeleton() {
  return (
    <div className="grid gap-4">
      <Skeleton className="h-8 w-full" />
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-14 w-full" />
      <Skeleton className="h-14 w-full" />
      <Skeleton className="h-8 w-full" />
    </div>
  );
}

export default function SignInPage({ searchParams }: PageProps<"/sign-in">) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">Sign in</CardTitle>
        <CardDescription>Welcome back to DevStash.</CardDescription>
      </CardHeader>
      <CardContent>
        <Suspense fallback={<SignInOptionsSkeleton />}>
          <SignInOptions searchParams={searchParams} />
        </Suspense>
      </CardContent>
      <CardFooter className="justify-center text-sm text-muted-foreground">
        Don&apos;t have an account?&nbsp;
        <Link href="/register" className="font-medium text-foreground underline-offset-4 hover:underline">
          Register
        </Link>
      </CardFooter>
    </Card>
  );
}
