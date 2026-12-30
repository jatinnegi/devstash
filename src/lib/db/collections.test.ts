import { beforeEach, describe, expect, it, vi } from "vitest";

import { prisma } from "@/lib/db";
import {
  createCollection,
  deleteCollection,
  getCollectionById,
  getCollectionOptions,
  getCollectionsPage,
  getFavoriteCollections,
  getRecentCollections,
  ownsCollections,
  setCollectionFavorite,
  updateCollection,
} from "@/lib/db/collections";

vi.mock("@/lib/db", () => ({
  prisma: {
    collection: {
      count: vi.fn(),
      create: vi.fn(),
      deleteMany: vi.fn(),
      findFirst: vi.fn(),
      findMany: vi.fn(),
      updateManyAndReturn: vi.fn(),
    },
    itemType: { findMany: vi.fn() },
    $executeRaw: vi.fn(),
    $queryRaw: vi.fn(),
  },
}));

const SNIPPET = { id: "type1", name: "snippet", icon: "Code", color: "#3b82f6" };
const NOTE = { id: "type2", name: "note", icon: "StickyNote", color: "#fde047" };

describe("collection card lists", () => {
  beforeEach(() => {
    vi.mocked(prisma.collection.findMany).mockResolvedValue([
      {
        id: "col1",
        name: "DevOps",
        description: null,
        isFavorite: true,
        defaultType: null,
        _count: { items: 3 },
      },
      {
        id: "col2",
        name: "Empty",
        description: "Nothing here",
        isFavorite: false,
        defaultType: NOTE,
        _count: { items: 0 },
      },
    ] as never);
    vi.mocked(prisma.itemType.findMany).mockResolvedValue([SNIPPET, NOTE] as never);
    vi.mocked(prisma.$queryRaw).mockResolvedValue([
      { collectionId: "col1", itemTypeId: "type2", count: 1 },
      { collectionId: "col1", itemTypeId: "type1", count: 2 },
    ]);
  });

  it.each([
    ["getCollectionsPage", () => getCollectionsPage("user1", 2), { skip: 24, take: 24 }],
    ["getRecentCollections", () => getRecentCollections("user1"), { skip: 0, take: 6 }],
  ])("%s reads the user's own collections, newest change first", async (_name, load, range) => {
    vi.mocked(prisma.collection.count).mockResolvedValue(26);

    await load();

    expect(prisma.collection.findMany).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        where: { userId: "user1" },
        orderBy: [{ updatedAt: "desc" }, { id: "desc" }],
        ...range,
      }),
    );
  });

  it("getCollectionsPage counts only the user's own collections", async () => {
    vi.mocked(prisma.collection.count).mockResolvedValue(26);

    expect(await getCollectionsPage("user1", 2)).toMatchObject({
      total: 26,
      page: 2,
      totalPages: 2,
    });
    expect(prisma.collection.count).toHaveBeenCalledExactlyOnceWith({
      where: { userId: "user1" },
    });
  });

  it("returns the item count and types, with the default type for empty collections", async () => {
    expect(await getRecentCollections("user1")).toEqual([
      {
        id: "col1",
        name: "DevOps",
        description: "",
        isFavorite: true,
        itemCount: 3,
        dominantType: SNIPPET,
        types: [SNIPPET, NOTE],
      },
      {
        id: "col2",
        name: "Empty",
        description: "Nothing here",
        isFavorite: false,
        itemCount: 0,
        dominantType: NOTE,
        types: [],
      },
    ]);
  });
});

describe("getCollectionById", () => {
  it("only looks for the collection among the user's own collections", async () => {
    const collection = { id: "col1", name: "DevOps", description: null, isFavorite: false };
    vi.mocked(prisma.collection.findFirst).mockResolvedValue(collection as never);

    expect(await getCollectionById("user1", "col1")).toEqual(collection);
    expect(prisma.collection.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: "col1", userId: "user1" } }),
    );
  });

  it("returns null when nothing is found", async () => {
    vi.mocked(prisma.collection.findFirst).mockResolvedValue(null);

    expect(await getCollectionById("user1", "col1")).toBeNull();
  });
});

describe("getFavoriteCollections", () => {
  it("returns only the user's own favorites, newest first, with ISO dates", async () => {
    const createdAt = new Date("2026-01-15T10:00:00Z");
    vi.mocked(prisma.collection.findMany).mockResolvedValue([
      { id: "col1", name: "DevOps", createdAt },
    ] as never);

    expect(await getFavoriteCollections("user1")).toEqual([
      { id: "col1", name: "DevOps", createdAt: "2026-01-15T10:00:00.000Z" },
    ]);
    expect(prisma.collection.findMany).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        where: { userId: "user1", isFavorite: true },
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      }),
    );
  });
});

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

describe("updateCollection", () => {
  it("changes only the user's own collection and returns it", async () => {
    const saved = { id: "col1", name: "DevOps" };
    vi.mocked(prisma.collection.updateManyAndReturn).mockResolvedValue([saved] as never);

    const data = { name: "DevOps", description: null };
    expect(await updateCollection("user1", "col1", data)).toEqual(saved);
    expect(prisma.collection.updateManyAndReturn).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ where: { id: "col1", userId: "user1" }, data }),
    );
  });

  it("returns null when nothing is found", async () => {
    vi.mocked(prisma.collection.updateManyAndReturn).mockResolvedValue([]);

    expect(await updateCollection("user1", "col1", { name: "DevOps" })).toBeNull();
  });
});

describe("deleteCollection", () => {
  it.each([
    [1, true],
    [0, false],
  ])("with %i of the user's own collections deleted returns %s", async (count, expected) => {
    vi.mocked(prisma.collection.deleteMany).mockResolvedValue({ count });

    expect(await deleteCollection("user1", "col1")).toBe(expected);
    expect(prisma.collection.deleteMany).toHaveBeenCalledExactlyOnceWith({
      where: { id: "col1", userId: "user1" },
    });
  });
});

describe("getCollectionOptions", () => {
  it("returns only the user's own collections, sorted by name", async () => {
    vi.mocked(prisma.collection.findMany).mockResolvedValue([
      { id: "col1", name: "DevOps", _count: { items: 3 } },
    ] as never);

    expect(await getCollectionOptions("user1")).toEqual([
      { id: "col1", name: "DevOps", itemCount: 3 },
    ]);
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

describe("setCollectionFavorite", () => {
  it.each([
    [1, true],
    [0, false],
  ])("with %i of the user's own rows changed returns %s", async (count, expected) => {
    vi.mocked(prisma.$executeRaw).mockResolvedValue(count);

    expect(await setCollectionFavorite("user1", "col1", true)).toBe(expected);
  });

  it("only changes the favorite of the user's own row, not `updatedAt`", async () => {
    vi.mocked(prisma.$executeRaw).mockResolvedValue(1);

    await setCollectionFavorite("user1", "col1", false);

    const [query, ...values] = vi.mocked(prisma.$executeRaw).mock.calls[0];
    const sql = (query as TemplateStringsArray).join("?").replace(/\s+/g, " ").trim();
    expect(sql).toBe(
      'UPDATE "Collection" SET "isFavorite" = ? WHERE "id" = ? AND "userId" = ?',
    );
    expect(values).toEqual([false, "col1", "user1"]);
  });
});
