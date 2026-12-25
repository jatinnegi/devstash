import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";

import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db";
import { EMAIL_VERIFICATION_ENABLED, sendEmailVerification } from "@/lib/email-verification";
import {
  checkRateLimit,
  getClientIp,
  getRateLimitMessage,
  getRetryAfterSeconds,
} from "@/lib/rate-limit";
import { registerSchema } from "@/lib/validations/auth";

const BCRYPT_ROUNDS = 12;

type RegisterResponse =
  | {
      success: true;
      data: {
        id: string;
        name: string | null;
        email: string | null;
        verificationRequired: boolean;
        emailSent: boolean;
      };
    }
  | { success: false; error: string };

// The account is kept if the email fails: the user can request a new link from sign-in.
async function trySendVerification(email: string) {
  try {
    await sendEmailVerification(email);
    return true;
  } catch (error) {
    console.error("Sending the verification email failed", error);
    return false;
  }
}

function errorResponse(error: string, status: number, headers?: HeadersInit) {
  return NextResponse.json<RegisterResponse>({ success: false, error }, { status, headers });
}

function isUniqueConstraintError(error: unknown) {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002"
  );
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return errorResponse("Invalid JSON body", 400);
  }

  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) {
    return errorResponse(parsed.error.issues[0]?.message ?? "Invalid input", 400);
  }

  const limit = await checkRateLimit("register", { ip: getClientIp(request.headers) });
  if (!limit.success) {
    const retryAfter = getRetryAfterSeconds(limit.reset);
    return errorResponse(getRateLimitMessage(retryAfter), 429, {
      "Retry-After": String(retryAfter),
    });
  }

  const { name, email, password } = parsed.data;
  const userExistsError = "An account with this email already exists";

  try {
    const existing = await prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });
    if (existing) {
      return errorResponse(userExistsError, 409);
    }

    // With verification off the account counts as verified, so turning it on later doesn't lock it out.
    const user = await prisma.user.create({
      data: {
        name,
        email,
        password: await bcrypt.hash(password, BCRYPT_ROUNDS),
        emailVerified: EMAIL_VERIFICATION_ENABLED ? null : new Date(),
      },
      select: { id: true, name: true, email: true },
    });

    const verificationRequired = EMAIL_VERIFICATION_ENABLED;
    const emailSent = verificationRequired && (await trySendVerification(email));

    return NextResponse.json<RegisterResponse>(
      { success: true, data: { ...user, verificationRequired, emailSent } },
      { status: 201 },
    );
  } catch (error) {
    // Two requests for the same email can both pass the check above.
    if (isUniqueConstraintError(error)) {
      return errorResponse(userExistsError, 409);
    }
    console.error("Registration failed", error);
    return errorResponse("Something went wrong. Please try again.", 500);
  }
}
