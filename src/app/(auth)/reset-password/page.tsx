import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { ResetLinkError } from "@/components/auth/ResetLinkError";
import { ResetOnLeave } from "@/components/auth/ResetOnLeave";
import { ResetPasswordForm } from "@/components/auth/ResetPasswordForm";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getResetTokenStatus } from "@/lib/password-reset";
import { resetPasswordTokenSchema } from "@/lib/validations/auth";

export const metadata: Metadata = {
  title: "Reset password · DevStash",
  // The URL holds the reset token; don't send it to other sites in the Referer header.
  referrer: "no-referrer",
};

async function ResetPasswordContent({ searchParams }: Pick<PageProps<"/reset-password">, "searchParams">) {
  const { token } = await searchParams;
  const parsed = resetPasswordTokenSchema.safeParse(Array.isArray(token) ? token[0] : token);
  if (!parsed.success) {
    return <ResetLinkError status="invalid" />;
  }

  const status = await getResetTokenStatus(parsed.data);
  if (status !== "valid") {
    return <ResetLinkError status={status} />;
  }
  return (
    <ResetOnLeave>
      <ResetPasswordForm token={parsed.data} />
    </ResetOnLeave>
  );
}

function ResetPasswordSkeleton() {
  return (
    <div className="grid gap-4">
      <Skeleton className="h-14 w-full" />
      <Skeleton className="h-14 w-full" />
      <Skeleton className="h-8 w-full" />
    </div>
  );
}

export default function ResetPasswordPage({ searchParams }: PageProps<"/reset-password">) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">Reset your password</CardTitle>
        <CardDescription>Choose a new password for your account.</CardDescription>
      </CardHeader>
      <CardContent>
        <Suspense fallback={<ResetPasswordSkeleton />}>
          <ResetPasswordContent searchParams={searchParams} />
        </Suspense>
      </CardContent>
      <CardFooter className="justify-center text-sm text-muted-foreground">
        <Link href="/sign-in" className="font-medium text-foreground underline-offset-4 hover:underline">
          Back to sign in
        </Link>
      </CardFooter>
    </Card>
  );
}
