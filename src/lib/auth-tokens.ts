import "server-only";

import { createHash, randomBytes } from "node:crypto";

const DEV_APP_URL = "http://localhost:3000";

/**
 * `VerificationToken.identifier` prefix for password reset tokens. Email verification
 * tokens use the plain email, so the two flows never delete or consume each other's tokens.
 */
export const PASSWORD_RESET_PREFIX = "password-reset:";

/** A random 32-byte token for an emailed link (43 base64url characters). */
export function createLinkToken() {
  return randomBytes(32).toString("base64url");
}

// Only the hash is stored, so a leaked database row can't be used as a link.
export function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

// Links use a configured URL, never the request's Host header, which a client controls.
export function getAppUrl() {
  const appUrl = process.env.APP_URL;
  if (appUrl) {
    return appUrl.replace(/\/$/, "");
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error("APP_URL is not set");
  }
  return DEV_APP_URL;
}
