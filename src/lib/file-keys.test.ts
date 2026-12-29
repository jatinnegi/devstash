import { describe, expect, it } from "vitest";

import { createFileKey, isUserFileKey } from "@/lib/file-keys";

describe("createFileKey", () => {
  it("combines the user's prefix, a random name and the extension", () => {
    expect(createFileKey("user1", "My Photo.PNG")).toMatch(/^user1\/[0-9a-f-]{36}\.png$/);
  });

  it("never returns the same key twice", () => {
    expect(createFileKey("user1", "a.png")).not.toBe(createFileKey("user1", "a.png"));
  });
});

describe("isUserFileKey", () => {
  it("accepts the user's own keys", () => {
    expect(isUserFileKey("user1", createFileKey("user1", "a.png"))).toBe(true);
  });

  it.each(["user2/a.png", "user10/a.png", "a.png", "user1"])("rejects %s", (key) => {
    expect(isUserFileKey("user1", key)).toBe(false);
  });
});
