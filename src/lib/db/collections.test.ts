import { describe, expect, it, vi } from "vitest";

import { prisma } from "@/lib/db";
import { createCollection, getCollectionOptions, ownsCollections } from "@/lib/db/collections";

vi.mock("@/lib/db", () => ({
  prisma: { collection: { count: vi.fn(), create: vi.fn(), findMany: vi.fn() } },
}));

describe("createCollection", () => {
  it("saves the collection for the given user and returns it", async () => {
    const saved = { id: "col1", name: "DevOps" };
    vi.mocked(prisma.collection.create).mockResolvedValue(saved as never);

    expect(await createCollection("user1", { name: "DevOps", description: null })).toEqual(saved);
    expect(prisma.collection.create).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ data: { name: "DevOps", description: null, userId: "user1" } }),
    );
  });
});

describe("getCollectionOptions", () => {
  it("returns only the user's own collections, sorted by name", async () => {
    const collections = [{ id: "col1", name: "DevOps" }];
    vi.mocked(prisma.collection.findMany).mockResolvedValue(collections as never);

    expect(await getCollectionOptions("user1")).toEqual(collections);
    expect(prisma.collection.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { userId: "user1" }, orderBy: { name: "asc" } }),
    );
  });
});

describe("ownsCollections", () => {
  it.each([
    [2, true],
    [1, false],
  ])("with %i of 2 collections found among the user's own returns %s", async (count, expected) => {
    vi.mocked(prisma.collection.count).mockResolvedValue(count);

    expect(await ownsCollections("user1", ["col1", "col2"])).toBe(expected);
    expect(prisma.collection.count).toHaveBeenCalledWith({
      where: { userId: "user1", id: { in: ["col1", "col2"] } },
    });
  });

  it("accepts an empty list without a query", async () => {
    expect(await ownsCollections("user1", [])).toBe(true);
    expect(prisma.collection.count).not.toHaveBeenCalled();
  });
});
