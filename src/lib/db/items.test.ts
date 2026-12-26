import { beforeEach, describe, expect, it, vi } from "vitest";

import { prisma } from "@/lib/db";
import { getItemById } from "@/lib/db/items";

vi.mock("@/lib/db", () => ({ prisma: { item: { findFirst: vi.fn() } } }));

const findFirst = vi.mocked(prisma.item.findFirst);

const ITEM_TYPE = { id: "type1", name: "snippet", slug: "snippets", icon: "Code", color: "#3b82f6" };

const ITEM_ROW = {
  id: "item1",
  title: "useAuth Hook",
  description: null,
  isFavorite: true,
  isPinned: false,
  createdAt: new Date("2026-01-15T10:00:00Z"),
  updatedAt: new Date("2026-01-16T10:00:00Z"),
  content: "const a = 1;",
  language: "typescript",
  url: null,
  fileName: null,
  itemType: ITEM_TYPE,
  tags: [{ name: "auth" }, { name: "react" }],
  collections: [{ collection: { id: "col1", name: "React Patterns" } }],
};

describe("getItemById", () => {
  beforeEach(() => {
    // The mock doesn't know which fields the query selects.
    findFirst.mockResolvedValue(ITEM_ROW as never);
  });

  it("only looks for the item among the user's own items", async () => {
    await getItemById("user1", "item1");

    expect(findFirst).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: "item1", userId: "user1" } }),
    );
  });

  it("returns null when nothing is found", async () => {
    findFirst.mockResolvedValue(null);

    expect(await getItemById("user1", "item1")).toBeNull();
  });

  it("returns the full item with plain tags, collections and ISO dates", async () => {
    expect(await getItemById("user1", "item1")).toEqual({
      id: "item1",
      title: "useAuth Hook",
      description: "",
      isFavorite: true,
      isPinned: false,
      createdAt: "2026-01-15T10:00:00.000Z",
      updatedAt: "2026-01-16T10:00:00.000Z",
      content: "const a = 1;",
      language: "typescript",
      url: null,
      fileName: null,
      itemType: ITEM_TYPE,
      tags: ["auth", "react"],
      collections: [{ id: "col1", name: "React Patterns" }],
    });
  });
});
