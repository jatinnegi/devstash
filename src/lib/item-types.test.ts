import { File, Terminal } from "lucide-react";
import { describe, expect, it } from "vitest";

import {
  getItemTypeClasses,
  getItemTypeFields,
  getItemTypeIcon,
  getItemTypeLabel,
  getItemTypeSortIndex,
  getSystemItemType,
  isProItemType,
  SYSTEM_ITEM_TYPES,
} from "@/lib/item-types";

describe("getItemTypeSortIndex", () => {
  it("orders the system types for the sidebar, with custom types last", () => {
    const names = ["custom", ...SYSTEM_ITEM_TYPES.map((type) => type.name)];
    const sorted = names.sort((a, b) => getItemTypeSortIndex(a) - getItemTypeSortIndex(b));

    expect(sorted).toEqual([
      "snippet",
      "prompt",
      "command",
      "note",
      "file",
      "image",
      "link",
      "custom",
    ]);
  });
});

describe("getItemTypeLabel", () => {
  it("capitalizes the slug", () => {
    expect(getItemTypeLabel("snippets")).toBe("Snippets");
  });
});

describe("getSystemItemType", () => {
  it.each([
    ["snippets", "snippet"],
    ["prompts", "prompt"],
    ["commands", "command"],
    ["notes", "note"],
    ["links", "link"],
    ["files", "file"],
    ["images", "image"],
  ])("finds the type of /items/%s", (slug, name) => {
    expect(getSystemItemType(slug)?.name).toBe(name);
  });

  it.each(["my-snippets", "snippet"])("has no type for /items/%s", (slug) => {
    expect(getSystemItemType(slug)).toBeUndefined();
  });
});

describe("getItemTypeFields", () => {
  it("gives every system type its own fields", () => {
    const fields = SYSTEM_ITEM_TYPES.map(({ name, contentType }) => {
      const enabled = Object.entries(getItemTypeFields({ typeName: name, contentType }));
      return [name, enabled.filter(([, shown]) => shown).map(([field]) => field)];
    });

    expect(Object.fromEntries(fields)).toEqual({
      snippet: ["content", "language"],
      prompt: ["content"],
      command: ["content", "language"],
      note: ["content"],
      link: ["url"],
      file: ["file"],
      image: ["file"],
    });
  });
});

describe("isProItemType", () => {
  it("flags only the file and image system types", () => {
    const proTypes = SYSTEM_ITEM_TYPES.filter(({ name }) => isProItemType({ name, isSystem: true }));
    expect(proTypes.map((type) => type.name)).toEqual(["file", "image"]);
  });

  it("never flags a custom type, even with the name of a Pro type", () => {
    expect(isProItemType({ name: "file", isSystem: false })).toBe(false);
  });
});

describe("getItemTypeIcon", () => {
  it("returns the icon for its name", () => {
    expect(getItemTypeIcon("Terminal")).toBe(Terminal);
  });

  it("falls back to the file icon for an unknown name", () => {
    expect(getItemTypeIcon("Unknown")).toBe(File);
  });
});

describe("getItemTypeClasses", () => {
  it.each(SYSTEM_ITEM_TYPES)("uses the $name color", ({ name, color }) => {
    expect(getItemTypeClasses(name)).toEqual({
      border: `border-l-[${color}]`,
      iconBg: `bg-[${color}]/10`,
    });
  });

  it("falls back to neutral classes for a custom type", () => {
    expect(getItemTypeClasses("custom")).toEqual({ border: "border-l-border", iconBg: "bg-muted" });
  });
});
