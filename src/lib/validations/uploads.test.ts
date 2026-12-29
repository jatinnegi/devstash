import { describe, expect, it } from "vitest";

import { uploadSchema } from "@/lib/validations/uploads";

const INPUT = { type: "image", fileName: "photo.png", contentType: "image/png", size: 100 };

function getErrors(input: unknown) {
  return uploadSchema.safeParse(input).error?.issues.map((issue) => issue.message) ?? [];
}

describe("uploadSchema", () => {
  it("accepts a valid file", () => {
    expect(uploadSchema.parse(INPUT)).toEqual(INPUT);
  });

  // The API only sends the first message.
  it("asks for a missing name first", () => {
    expect(getErrors({ ...INPUT, fileName: " " })[0]).toBe("The file needs a name");
  });

  it.each(["../photo.png", "a\\photo.png", "photo\n.png", `${"a".repeat(252)}.png`])(
    "rejects the name %j",
    (fileName) => {
      expect(getErrors({ ...INPUT, fileName })).toHaveLength(1);
    },
  );

  it("applies the rules of the item type", () => {
    expect(getErrors({ ...INPUT, type: "file" })[0]).toMatch(/isn't supported/);
    expect(getErrors({ ...INPUT, size: 5 * 1024 * 1024 + 1 })).toEqual([
      "This file is too large. The limit is 5 MB.",
    ]);
  });

  it.each([null, {}, { ...INPUT, type: "snippet" }, { ...INPUT, size: 1.5 }, { ...INPUT, size: "1" }])(
    "rejects %j",
    (input) => {
      expect(uploadSchema.safeParse(input).success).toBe(false);
    },
  );
});
