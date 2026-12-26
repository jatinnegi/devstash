import { describe, expect, it } from "vitest";

import { formatTags, parseTags } from "@/lib/tags";

describe("parseTags", () => {
  it.each([
    ["react, hooks", ["react", "hooks"]],
    ["  react ,,  code review, ", ["react", "code review"]],
    ["", []],
    [" , ", []],
  ])("parses %j", (text, tags) => {
    expect(parseTags(text)).toEqual(tags);
  });

  it("reads back what formatTags writes", () => {
    expect(parseTags(formatTags(["react", "code review"]))).toEqual(["react", "code review"]);
  });
});
