import NextAuth from "next-auth";
import { NextResponse } from "next/server";

import authConfig from "@/auth.config";

// Separate Auth.js instance without the Prisma adapter, so the proxy never touches the database.
const { auth } = NextAuth(authConfig);

export const proxy = auth((req) => {
  if (req.auth) {
    return NextResponse.next();
  }

  const signInUrl = new URL("/sign-in", req.nextUrl.origin);
  signInUrl.searchParams.set("callbackUrl", req.nextUrl.pathname + req.nextUrl.search);
  return NextResponse.redirect(signInUrl);
});

export const config = {
  matcher: [
    "/collections/:path*",
    "/dashboard/:path*",
    "/favorites/:path*",
    "/items/:path*",
    "/profile/:path*",
    "/settings/:path*",
  ],
};
