import { NextResponse, type NextRequest } from "next/server";

import { handlers } from "@/auth";
import { getRateLimitMessage, parseRateLimitCode } from "@/lib/rate-limit";

export const { GET } = handlers;

const CREDENTIALS_CALLBACK_PATH = "/api/auth/callback/credentials";

// Auth.js reports errors as a redirect, or as `{ url }` when the client asks for JSON.
async function getResultUrl(response: Response) {
  const location = response.headers.get("Location");
  if (location) {
    return location;
  }
  const body: unknown = await response.clone().json().catch(() => null);
  return body && typeof body === "object" && "url" in body && typeof body.url === "string"
    ? body.url
    : null;
}

// The sign-in form uses a Server Action; this covers requests sent straight to the endpoint.
export async function POST(request: NextRequest) {
  const response = await handlers.POST(request);
  if (request.nextUrl.pathname !== CREDENTIALS_CALLBACK_PATH) {
    return response;
  }

  const url = await getResultUrl(response);
  const code = url && URL.canParse(url) ? new URL(url).searchParams.get("code") : null;
  const retryAfter = parseRateLimitCode(code);
  if (retryAfter === null) {
    return response;
  }
  return NextResponse.json(
    { error: getRateLimitMessage(retryAfter) },
    { status: 429, headers: { "Retry-After": String(retryAfter) } },
  );
}
