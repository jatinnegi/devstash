import { describe, expect, it } from "vitest";
import * as z from "zod";

import {
  changePasswordSchema,
  registerSchema,
  resetPasswordSchema,
  signInSchema,
  verifyEmailTokenSchema,
} from "@/lib/validations/auth";

const VALID_TOKEN = "a".repeat(43);

function getFieldErrors<T>(result: z.ZodSafeParseResult<T>) {
  return result.success ? {} : z.flattenError(result.error).fieldErrors;
}

describe("signInSchema", () => {
  it("trims and lowercases the email", () => {
    const result = signInSchema.parse({ email: "  Demo@DevStash.io ", password: "x" });
    expect(result.email).toBe("demo@devstash.io");
  });

  it("rejects an invalid email and an empty password", () => {
    expect(getFieldErrors(signInSchema.safeParse({ email: "demo", password: "" }))).toEqual({
      email: ["Enter a valid email address"],
      password: ["Password is required"],
    });
  });
});

describe("registerSchema", () => {
  const input = {
    name: "Demo",
    email: "demo@devstash.io",
    password: "12345678",
    confirmPassword: "12345678",
  };

  it.each([8, 72])("accepts a password of %i characters", (length) => {
    const password = "a".repeat(length);
    const result = registerSchema.safeParse({ ...input, password, confirmPassword: password });
    expect(result.success).toBe(true);
  });

  it.each([
    [7, "Password must be at least 8 characters"],
    [73, "Password must be at most 72 characters"],
  ])("rejects a password of %i characters", (length, message) => {
    const password = "a".repeat(length);
    const result = registerSchema.safeParse({ ...input, password, confirmPassword: password });
    expect(getFieldErrors(result)).toEqual({ password: [message] });
  });

  it("reports different passwords on the confirmation field", () => {
    const result = registerSchema.safeParse({ ...input, confirmPassword: "87654321" });
    expect(getFieldErrors(result)).toEqual({ confirmPassword: ["Passwords do not match"] });
  });

  it("rejects a name with only spaces", () => {
    const result = registerSchema.safeParse({ ...input, name: "   " });
    expect(getFieldErrors(result)).toEqual({ name: ["Name is required"] });
  });
});

describe("verifyEmailTokenSchema", () => {
  it("accepts a 43-character base64url token", () => {
    expect(verifyEmailTokenSchema.safeParse(VALID_TOKEN).success).toBe(true);
  });

  it.each(["", "a".repeat(42), "a".repeat(44), `${"a".repeat(42)}+`])("rejects %j", (token) => {
    expect(verifyEmailTokenSchema.safeParse(token).success).toBe(false);
  });
});

describe("resetPasswordSchema", () => {
  it("reports different passwords on the confirmation field", () => {
    const result = resetPasswordSchema.safeParse({
      token: VALID_TOKEN,
      password: "12345678",
      confirmPassword: "87654321",
    });
    expect(getFieldErrors(result)).toEqual({ confirmPassword: ["Passwords do not match"] });
  });
});

describe("changePasswordSchema", () => {
  it("requires the current password", () => {
    const result = changePasswordSchema.safeParse({
      currentPassword: "",
      password: "12345678",
      confirmPassword: "12345678",
    });
    expect(getFieldErrors(result)).toEqual({ currentPassword: ["Current password is required"] });
  });
});
