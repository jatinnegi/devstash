import { describe, expect, it } from "vitest";
import * as z from "zod";

import { createCollectionSchema } from "@/lib/validations/collections";

describe("createCollectionSchema", () => {
  it("trims the name and description", () => {
    expect(createCollectionSchema.parse({ name: " DevOps ", description: " CI " })).toEqual({
      name: "DevOps",
      description: "CI",
    });
  });

  it("turns a blank description into null", () => {
    expect(createCollectionSchema.parse({ name: "DevOps", description: "  " }).description).toBeNull();
  });

  it("accepts a missing description", () => {
    expect(createCollectionSchema.safeParse({ name: "DevOps" }).success).toBe(true);
  });

  it.each(["", "   "])("rejects the name %j", (name) => {
    const result = createCollectionSchema.safeParse({ name });
    expect(result.error && z.flattenError(result.error).fieldErrors).toEqual({
      name: ["Name is required"],
    });
  });
});
