import { NextResponse, type NextRequest } from "next/server";

import { verifyEmailToken, type VerifyEmailResult } from "@/lib/email-verification";
import { verifyEmailTokenSchema } from "@/lib/validations/auth";

const RESULT_PARAMS: Record<VerifyEmailResult, [string, string]> = {
  verified: ["verified", "1"],
  expired: ["error", "VerificationLinkExpired"],
  invalid: ["error", "VerificationLinkInvalid"],
};

function redirectToSignIn(request: NextRequest, result: VerifyEmailResult) {
  const url = new URL("/sign-in", request.nextUrl);
  url.searchParams.set(...RESULT_PARAMS[result]);
  return NextResponse.redirect(url);
}

export async function GET(request: NextRequest) {
  const parsed = verifyEmailTokenSchema.safeParse(request.nextUrl.searchParams.get("token"));
  if (!parsed.success) {
    return redirectToSignIn(request, "invalid");
  }

  try {
    return redirectToSignIn(request, await verifyEmailToken(parsed.data));
  } catch (error) {
    console.error("Email verification failed", error);
    return redirectToSignIn(request, "invalid");
  }
}
