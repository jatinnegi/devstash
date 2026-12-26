import { describe, expect, it } from "vitest";

import { itemIdSchema } from "@/lib/validations/items";

describe("itemIdSchema", () => {
  it("accepts a cuid", () => {
    expect(itemIdSchema.safeParse("cmj3x1a2b0000abcd1234efgh").success).toBe(true);
  });

  it.each(["", "a".repeat(65), "../users", "abc\u0000", "abc\n", "a b"])("rejects %j", (id) => {
    expect(itemIdSchema.safeParse(id).success).toBe(false);
  });
});
