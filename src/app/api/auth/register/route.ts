import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";

import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db";
import { sendEmailVerification } from "@/lib/email-verification";
import { registerSchema } from "@/lib/validations/auth";

const BCRYPT_ROUNDS = 12;

type RegisterResponse =
  | {
      success: true;
      data: { id: string; name: string | null; email: string | null; emailSent: boolean };
    }
  | { success: false; error: string };

function errorResponse(error: string, status: number) {
  return NextResponse.json<RegisterResponse>({ success: false, error }, { status });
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

    const user = await prisma.user.create({
      data: { name, email, password: await bcrypt.hash(password, BCRYPT_ROUNDS) },
      select: { id: true, name: true, email: true },
    });

    // The account is kept if the email fails: the user can request a new link from sign-in.
    let emailSent = true;
    try {
      await sendEmailVerification(email);
    } catch (error) {
      emailSent = false;
      console.error("Sending the verification email failed", error);
    }

    return NextResponse.json<RegisterResponse>(
      { success: true, data: { ...user, emailSent } },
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
