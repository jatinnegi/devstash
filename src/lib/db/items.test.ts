import { beforeEach, describe, expect, it, vi } from "vitest";

import { prisma } from "@/lib/db";
import { Prisma } from "@/generated/prisma/client";
import {
  createItem,
  deleteItem,
  getFavoriteItems,
  getItemById,
  getItemFile,
  getItemKind,
  getItemsByCollection,
  getItemsByType,
  getPinnedItems,
  getRecentItems,
  isFileSaved,
  setItemFavorite,
  setItemPinned,
  updateItem,
} from "@/lib/db/items";

vi.mock("@/lib/db", () => ({
  prisma: {
    item: {
      count: vi.fn(),
      create: vi.fn(),
      delete: vi.fn(),
      findFirst: vi.fn(),
      findMany: vi.fn(),
      update: vi.fn(),
    },
    itemType: { findFirstOrThrow: vi.fn() },
    $executeRaw: vi.fn(),
    $transaction: vi.fn(),
  },
}));

const findFirst = vi.mocked(prisma.item.findFirst);
const transaction = vi.mocked(prisma.$transaction);

const ITEM_TYPE = { id: "type1", name: "snippet", slug: "snippets", icon: "Code", color: "#3b82f6" };

const ITEM_ROW = {
  id: "item1",
  title: "useAuth Hook",
  description: null,
  isFavorite: true,
  isPinned: false,
  contentType: "TEXT",
  createdAt: new Date("2026-01-15T10:00:00Z"),
  updatedAt: new Date("2026-01-16T10:00:00Z"),
  content: "const a = 1;",
  language: "typescript",
  url: null,
  fileName: null,
  fileSize: null,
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
      contentType: "TEXT",
      createdAt: "2026-01-15T10:00:00.000Z",
      updatedAt: "2026-01-16T10:00:00.000Z",
      content: "const a = 1;",
      language: "typescript",
      url: null,
      fileName: null,
      fileSize: null,
      itemType: ITEM_TYPE,
      tags: ["auth", "react"],
      collections: [{ id: "col1", name: "React Patterns" }],
    });
  });
});

describe("item card lists", () => {
  const findMany = vi.mocked(prisma.item.findMany);

  it.each([
    ["getPinnedItems", () => getPinnedItems("user1"), { isPinned: true }],
    ["getRecentItems", () => getRecentItems("user1"), {}],
    ["getFavoriteItems", () => getFavoriteItems("user1"), { isFavorite: true }],
    [
      "getItemsByType",
      async () => (await getItemsByType("user1", "type1", 1)).rows,
      { itemTypeId: "type1" },
    ],
    [
      "getItemsByCollection",
      async () => (await getItemsByCollection("user1", "col1", 1)).rows,
      { collections: { some: { collectionId: "col1" } } },
    ],
  ])("%s returns the user's own items with their file name and size", async (_name, load, where) => {
    const file = { fileName: "Report.pdf", fileSize: 2048 };
    findMany.mockResolvedValue([{ ...ITEM_ROW, ...file }] as never);

    expect(await load()).toEqual([expect.objectContaining({ id: "item1", ...file })]);
    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId: "user1", ...where },
        select: expect.objectContaining({ fileName: true, fileSize: true }),
      }),
    );
  });

  it("getRecentItems only loads the dashboard's 10 items", async () => {
    findMany.mockResolvedValue([]);

    await getRecentItems("user1");

    expect(findMany).toHaveBeenCalledWith(expect.objectContaining({ take: 10 }));
  });

  it.each([
    ["getItemsByType", () => getItemsByType("user1", "type1", 2), { itemTypeId: "type1" }],
    [
      "getItemsByCollection",
      () => getItemsByCollection("user1", "col1", 2),
      { collections: { some: { collectionId: "col1" } } },
    ],
  ])("%s loads one page and counts the same items", async (_name, load, where) => {
    findMany.mockResolvedValue([ITEM_ROW] as never);
    vi.mocked(prisma.item.count).mockResolvedValue(25);

    expect(await load()).toMatchObject({
      rows: [{ id: "item1" }],
      total: 25,
      page: 2,
      totalPages: 2,
    });
    expect(findMany).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        skip: 24,
        take: 24,
        orderBy: [{ isPinned: "desc" }, { createdAt: "desc" }, { id: "desc" }],
      }),
    );
    expect(prisma.item.count).toHaveBeenCalledExactlyOnceWith({
      where: { userId: "user1", ...where },
    });
  });
});

describe("getItemKind", () => {
  it("reads the kind from the user's own item", async () => {
    findFirst.mockResolvedValue({ contentType: "TEXT", itemType: { name: "snippet" } } as never);

    expect(await getItemKind("user1", "item1")).toEqual({
      contentType: "TEXT",
      typeName: "snippet",
    });
    expect(findFirst).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: "item1", userId: "user1" } }),
    );
  });

  it("returns null when nothing is found", async () => {
    findFirst.mockResolvedValue(null);

    expect(await getItemKind("user1", "item1")).toBeNull();
  });
});

describe("getItemFile", () => {
  it("only looks for the file among the user's own items", async () => {
    findFirst.mockResolvedValue({ fileUrl: "user1/a.pdf", fileName: "Report.pdf" } as never);

    expect(await getItemFile("user1", "item1")).toEqual({
      key: "user1/a.pdf",
      fileName: "Report.pdf",
    });
    expect(findFirst).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: "item1", userId: "user1" } }),
    );
  });

  it.each([null, { fileUrl: null, fileName: null }])("returns null for %j", async (item) => {
    findFirst.mockResolvedValue(item as never);

    expect(await getItemFile("user1", "item1")).toBeNull();
  });
});

describe("isFileSaved", () => {
  it.each([
    [{ id: "item1" }, true],
    [null, false],
  ])("returns whether the user has an item with the file (%j)", async (item, expected) => {
    findFirst.mockResolvedValue(item as never);

    expect(await isFileSaved("user1", "user1/a.pdf")).toBe(expected);
    expect(findFirst).toHaveBeenCalledWith(
      expect.objectContaining({ where: { userId: "user1", fileUrl: "user1/a.pdf" } }),
    );
  });
});

describe("deleteItem", () => {
  const deleteOne = vi.mocked(prisma.item.delete);

  it("only deletes the user's own item and returns the key of its file", async () => {
    deleteOne.mockResolvedValue({ fileUrl: "user1/a.pdf" } as never);

    expect(await deleteItem("user1", "item1")).toEqual({ fileKey: "user1/a.pdf" });
    expect(deleteOne).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: "item1", userId: "user1" } }),
    );
  });

  it("returns null when the item doesn't exist or belongs to someone else", async () => {
    deleteOne.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError("Not found", { code: "P2025", clientVersion: "7" }),
    );

    expect(await deleteItem("user1", "item1")).toBeNull();
  });

  it("passes other database errors on", async () => {
    deleteOne.mockRejectedValue(new Error("database down"));

    await expect(deleteItem("user1", "item1")).rejects.toThrow("database down");
  });
});

describe("createItem", () => {
  const KIND = { contentType: "TEXT", typeName: "snippet" } as const;
  const DATA = { title: "Title", description: null, content: "const a = 1;", tags: ["react"] };
  const findType = vi.mocked(prisma.itemType.findFirstOrThrow);

  beforeEach(() => {
    findType.mockResolvedValue({ id: "type1" } as never);
    transaction.mockResolvedValue([ITEM_ROW] as never);
  });

  it("creates the item for the user, with the system type and the user's tags", async () => {
    await createItem("user1", KIND, DATA);

    expect(findType).toHaveBeenCalledWith(
      expect.objectContaining({ where: { name: "snippet", isSystem: true } }),
    );
    expect(prisma.item.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: {
          title: "Title",
          description: null,
          content: "const a = 1;",
          contentType: "TEXT",
          userId: "user1",
          itemTypeId: "type1",
          tags: {
            connectOrCreate: [
              {
                where: { userId_name: { userId: "user1", name: "react" } },
                create: { userId: "user1", name: "react" },
              },
            ],
          },
        },
      }),
    );
  });

  it("returns the new item in the same shape as getItemById", async () => {
    findFirst.mockResolvedValue(ITEM_ROW as never);

    expect(await createItem("user1", KIND, DATA)).toEqual(await getItemById("user1", "item1"));
  });

  it("adds the item to the given collections", async () => {
    await createItem("user1", KIND, { ...DATA, collectionIds: ["col1", "col2"] });

    const { data } = vi.mocked(prisma.item.create).mock.calls[0][0];
    expect(data.collections).toMatchObject({
      createMany: { data: [{ collectionId: "col1" }, { collectionId: "col2" }] },
    });
    expect(data).not.toHaveProperty("collectionIds");
  });

  it("creates nothing when the system type is missing", async () => {
    findType.mockRejectedValue(new Error("No record found"));

    await expect(createItem("user1", KIND, DATA)).rejects.toThrow("No record found");
    expect(prisma.item.create).not.toHaveBeenCalled();
  });
});

describe("updateItem", () => {
  const DATA = { title: "New title", description: null, tags: ["react", "new"] };

  beforeEach(() => {
    transaction.mockResolvedValue([ITEM_ROW] as never);
  });

  it("only updates the user's own item and replaces its tags with the user's tags", async () => {
    await updateItem("user1", "item1", DATA);

    expect(prisma.item.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "item1", userId: "user1" },
        data: {
          title: "New title",
          description: null,
          tags: {
            set: [],
            connectOrCreate: [
              {
                where: { userId_name: { userId: "user1", name: "react" } },
                create: { userId: "user1", name: "react" },
              },
              {
                where: { userId_name: { userId: "user1", name: "new" } },
                create: { userId: "user1", name: "new" },
              },
            ],
          },
        },
      }),
    );
  });

  it("leaves the collections unchanged when none are given", async () => {
    await updateItem("user1", "item1", DATA);

    expect(vi.mocked(prisma.item.update).mock.calls[0][0].data.collections).toBeUndefined();
  });

  it.each([[["col1", "col2"]], [[]]])(
    "removes the item from all collections except %j and keeps existing rows",
    async (collectionIds) => {
      await updateItem("user1", "item1", { ...DATA, collectionIds });

      expect(vi.mocked(prisma.item.update).mock.calls[0][0].data.collections).toEqual({
        deleteMany: { collectionId: { notIn: collectionIds } },
        createMany: {
          data: collectionIds.map((collectionId) => ({ collectionId })),
          skipDuplicates: true,
        },
      });
    },
  );

  it("returns the updated item in the same shape as getItemById", async () => {
    findFirst.mockResolvedValue(ITEM_ROW as never);

    expect(await updateItem("user1", "item1", DATA)).toEqual(await getItemById("user1", "item1"));
  });

  it("returns null when the item doesn't exist or belongs to someone else", async () => {
    transaction.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError("Not found", { code: "P2025", clientVersion: "7" }),
    );

    expect(await updateItem("user1", "item1", DATA)).toBeNull();
  });

  it("passes other database errors on", async () => {
    transaction.mockRejectedValue(new Error("database down"));

    await expect(updateItem("user1", "item1", DATA)).rejects.toThrow("database down");
  });
});

describe("setItemFavorite", () => {
  it.each([
    [1, true],
    [0, false],
  ])("with %i of the user's own rows changed returns %s", async (count, expected) => {
    vi.mocked(prisma.$executeRaw).mockResolvedValue(count);

    expect(await setItemFavorite("user1", "item1", true)).toBe(expected);
  });

  it("only changes the favorite of the user's own row, not `updatedAt`", async () => {
    vi.mocked(prisma.$executeRaw).mockResolvedValue(1);

    await setItemFavorite("user1", "item1", false);

    const [query, ...values] = vi.mocked(prisma.$executeRaw).mock.calls[0];
    const sql = (query as TemplateStringsArray).join("?").replace(/\s+/g, " ").trim();
    expect(sql).toBe(
      'UPDATE "Item" SET "isFavorite" = ? WHERE "id" = ? AND "userId" = ?',
    );
    expect(values).toEqual([false, "item1", "user1"]);
  });
});

describe("setItemPinned", () => {
  it.each([
    [1, true],
    [0, false],
  ])("with %i of the user's own rows changed returns %s", async (count, expected) => {
    vi.mocked(prisma.$executeRaw).mockResolvedValue(count);

    expect(await setItemPinned("user1", "item1", true)).toBe(expected);
  });

  it("only changes the pin of the user's own row, not `updatedAt`", async () => {
    vi.mocked(prisma.$executeRaw).mockResolvedValue(1);

    await setItemPinned("user1", "item1", false);

    const [query, ...values] = vi.mocked(prisma.$executeRaw).mock.calls[0];
    const sql = (query as TemplateStringsArray).join("?").replace(/\s+/g, " ").trim();
    expect(sql).toBe(
      'UPDATE "Item" SET "isPinned" = ? WHERE "id" = ? AND "userId" = ?',
    );
    expect(values).toEqual([false, "item1", "user1"]);
  });
});
