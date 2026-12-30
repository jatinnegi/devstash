import { describe, expect, it } from "vitest";
import * as z from "zod";

import { createItemSchema, itemIdSchema, updateItemSchema } from "@/lib/validations/items";

describe("itemIdSchema", () => {
  it("accepts a cuid", () => {
    expect(itemIdSchema.safeParse("cmj3x1a2b0000abcd1234efgh").success).toBe(true);
  });

  it.each(["", "a".repeat(65), "../users", "abc\u0000", "abc\n", "a b"])("rejects %j", (id) => {
    expect(itemIdSchema.safeParse(id).success).toBe(false);
  });
});

describe("createItemSchema", () => {
  it.each(["snippet", "prompt", "command", "note", "link", "file", "image"])("accepts the type %s", (type) => {
    expect(createItemSchema.safeParse({ type, title: "Title", tags: [] }).success).toBe(true);
  });

  it.each(["custom", undefined])("rejects the type %s", (type) => {
    const result = createItemSchema.safeParse({ type, title: "Title", tags: [] });
    expect(result.error && z.flattenError(result.error).fieldErrors).toEqual({
      type: ["Choose a type"],
    });
  });
});

describe("createItemSchema file", () => {
  const INPUT = { type: "file", title: "Title", tags: [] };

  it("accepts an uploaded file", () => {
    const file = { key: "user1/abc.pdf", name: "Report.pdf" };
    expect(createItemSchema.parse({ ...INPUT, file }).file).toEqual(file);
  });

  it.each([{ key: "", name: "a.pdf" }, { key: "user1/abc.pdf", name: "../a.pdf" }, "a.pdf"])(
    "rejects %j",
    (file) => {
      const result = createItemSchema.safeParse({ ...INPUT, file });
      expect(result.error && z.flattenError(result.error).fieldErrors).toHaveProperty("file");
    },
  );
});

describe("updateItemSchema", () => {
  const INPUT = { title: "Title", tags: [] };

  function getFieldErrors(input: unknown) {
    const result = updateItemSchema.safeParse(input);
    return result.success ? {} : z.flattenError(result.error).fieldErrors;
  }

  it("trims the title and rejects one with only spaces", () => {
    expect(updateItemSchema.parse({ ...INPUT, title: "  Title " }).title).toBe("Title");
    expect(getFieldErrors({ ...INPUT, title: "   " })).toEqual({ title: ["Title is required"] });
  });

  it("turns blank text into null", () => {
    const input = { ...INPUT, description: " ", content: " \n", language: "" };
    expect(updateItemSchema.parse(input)).toMatchObject({
      description: null,
      content: null,
      language: null,
    });
  });

  it("keeps the whitespace around content", () => {
    const content = "  indented();\n";
    expect(updateItemSchema.parse({ ...INPUT, content }).content).toBe(content);
  });

  it("leaves out fields that weren't sent", () => {
    expect(updateItemSchema.parse(INPUT)).toEqual(INPUT);
  });

  it.each(["https://example.com/a?b=c", "http://localhost:3000", null])(
    "accepts the URL %j",
    (url) => {
      expect(updateItemSchema.parse({ ...INPUT, url }).url).toBe(url);
    },
  );

  it.each(["", "example.com", "javascript:alert(1)", "ftp://example.com"])(
    "rejects the URL %j",
    (url) => {
      expect(getFieldErrors({ ...INPUT, url })).toEqual({
        url: ["Enter a valid URL, starting with http:// or https://"],
      });
    },
  );

  it("removes duplicate collections and accepts none", () => {
    const parse = (collectionIds: string[]) =>
      updateItemSchema.parse({ ...INPUT, collectionIds }).collectionIds;
    expect(parse(["col1", "col2", "col1"])).toEqual(["col1", "col2"]);
    expect(parse([])).toEqual([]);
  });

  it("rejects a malformed collection ID", () => {
    expect(getFieldErrors({ ...INPUT, collectionIds: ["col1", "../users"] })).toEqual({
      collectionIds: ["Choose from your collections"],
    });
  });

  it("trims tags, removes duplicates and rejects empty ones", () => {
    expect(updateItemSchema.parse({ ...INPUT, tags: ["react ", "react", "ts"] }).tags).toEqual([
      "react",
      "ts",
    ]);
    expect(getFieldErrors({ ...INPUT, tags: ["react", " "] })).toEqual({
      tags: ["Tags can't be empty"],
    });
  });
});
