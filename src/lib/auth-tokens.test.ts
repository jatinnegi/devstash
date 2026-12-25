import { describe, expect, it, vi } from "vitest";

import { createLinkToken, getAppUrl, hashToken } from "@/lib/auth-tokens";
import { verifyEmailTokenSchema } from "@/lib/validations/auth";

describe("createLinkToken", () => {
  it("creates tokens that the link token schema accepts", () => {
    expect(verifyEmailTokenSchema.safeParse(createLinkToken()).success).toBe(true);
  });

  it("creates a different token each time", () => {
    expect(createLinkToken()).not.toBe(createLinkToken());
  });
});

describe("hashToken", () => {
  it("returns the SHA-256 hash as hex", () => {
    expect(hashToken("abc")).toBe(
      "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
    );
  });
});

describe("getAppUrl", () => {
  it("removes a trailing slash from APP_URL", () => {
    vi.stubEnv("APP_URL", "https://devstash.example/");
    expect(getAppUrl()).toBe("https://devstash.example");
  });

  it("falls back to localhost outside production", () => {
    vi.stubEnv("APP_URL", "");
    expect(getAppUrl()).toBe("http://localhost:3000");
  });

  it("throws in production when APP_URL is not set", () => {
    vi.stubEnv("APP_URL", "");
    vi.stubEnv("NODE_ENV", "production");
    expect(() => getAppUrl()).toThrow("APP_URL is not set");
  });
});
