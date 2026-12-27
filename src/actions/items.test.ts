import { beforeEach, describe, expect, it, vi } from "vitest";

import { createItem, deleteItem, updateItem } from "@/actions/items";
import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import {
  createItem as createItemInDb,
  getItemKind,
  updateItem as updateItemInDb,
} from "@/lib/db/items";

vi.mock("@/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/db", () => ({ prisma: { item: { deleteMany: vi.fn() } } }));
vi.mock("@/lib/db/items", () => ({
  createItem: vi.fn(),
  getItemKind: vi.fn(),
  updateItem: vi.fn(),
}));

const USER_ID = "user1";
const ITEM_ID = "item1";
const ITEM = { id: ITEM_ID, title: "Title" };
const INPUT = {
  title: " Title ",
  description: "",
  content: "const a = 1;",
  language: "typescript",
  url: "https://example.com",
  tags: ["react"],
};
const NOT_FOUND = { success: false, error: "Item not found. It may have been deleted." };

function mockSession(session: { user: { id: string } } | null) {
  // `auth` has several overloads; the action uses the one that returns the session.
  vi.mocked(auth).mockResolvedValue(session as never);
}

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  mockSession({ user: { id: USER_ID } });
  vi.mocked(getItemKind).mockResolvedValue({ contentType: "TEXT", typeName: "snippet" });
  vi.mocked(createItemInDb).mockResolvedValue(ITEM as never);
  vi.mocked(updateItemInDb).mockResolvedValue(ITEM as never);
  vi.mocked(prisma.item.deleteMany).mockResolvedValue({ count: 1 });
});

describe("createItem", () => {
  it("creates the item for the signed-in user and returns it", async () => {
    expect(await createItem({ ...INPUT, type: "snippet" })).toEqual({ success: true, data: ITEM });
    expect(createItemInDb).toHaveBeenCalledExactlyOnceWith(
      USER_ID,
      { contentType: "TEXT", typeName: "snippet" },
      {
        title: "Title",
        description: null,
        content: "const a = 1;",
        language: "typescript",
        url: undefined,
        tags: ["react"],
      },
    );
  });

  it.each([
    ["snippet", "TEXT", { content: INPUT.content, language: INPUT.language, url: undefined }],
    ["command", "TEXT", { content: INPUT.content, language: INPUT.language, url: undefined }],
    ["prompt", "TEXT", { content: INPUT.content, language: undefined, url: undefined }],
    ["note", "TEXT", { content: INPUT.content, language: undefined, url: undefined }],
    ["link", "URL", { content: undefined, language: undefined, url: INPUT.url }],
  ] as const)("only saves the fields of a %s", async (type, contentType, saved) => {
    await createItem({ ...INPUT, type });

    const [, kind, data] = vi.mocked(createItemInDb).mock.calls[0];
    expect(kind).toEqual({ contentType, typeName: type });
    expect(data).toMatchObject(saved);
  });

  it("rejects a signed-out user without touching the database", async () => {
    mockSession(null);

    expect(await createItem({ ...INPUT, type: "snippet" })).toEqual({
      success: false,
      error: "You're signed out. Sign in again to create this item.",
    });
    expect(createItemInDb).not.toHaveBeenCalled();
  });

  it("returns field errors for invalid input", async () => {
    expect(await createItem({ ...INPUT, type: "file" as never, title: " " })).toEqual({
      success: false,
      error: "Check the highlighted fields.",
      fieldErrors: { type: ["Choose a type"], title: ["Title is required"] },
    });
    expect(createItemInDb).not.toHaveBeenCalled();
  });

  it.each([
    ["snippet", { content: " " }, { content: ["Content is required"] }],
    ["note", {}, { content: ["Content is required"] }],
    ["link", { url: null }, { url: ["URL is required"] }],
    ["link", {}, { url: ["URL is required"] }],
  ] as const)("rejects a %s with %j", async (type, input, fieldErrors) => {
    expect(await createItem({ type, title: "Title", tags: [], ...input })).toMatchObject({
      success: false,
      fieldErrors,
    });
    expect(createItemInDb).not.toHaveBeenCalled();
  });

  it("returns an error when creating fails", async () => {
    vi.mocked(createItemInDb).mockRejectedValue(new Error("database down"));

    expect(await createItem({ ...INPUT, type: "snippet" })).toEqual({
      success: false,
      error: "Could not create the item. Please try again.",
    });
  });
});

describe("updateItem", () => {
  it("saves the validated fields for the signed-in user and returns the item", async () => {
    expect(await updateItem(ITEM_ID, INPUT)).toEqual({ success: true, data: ITEM });
    expect(getItemKind).toHaveBeenCalledWith(USER_ID, ITEM_ID);
    expect(updateItemInDb).toHaveBeenCalledWith(USER_ID, ITEM_ID, {
      title: "Title",
      description: null,
      content: "const a = 1;",
      language: "typescript",
      url: undefined,
      tags: ["react"],
    });
  });

  it.each([
    ["TEXT", "note", { content: INPUT.content, language: undefined, url: undefined }],
    ["URL", "link", { content: undefined, language: undefined, url: INPUT.url }],
    ["FILE", "file", { content: undefined, language: undefined, url: undefined }],
  ] as const)("only saves the fields of a %s item (%s)", async (contentType, typeName, saved) => {
    vi.mocked(getItemKind).mockResolvedValue({ contentType, typeName });

    await updateItem(ITEM_ID, INPUT);

    expect(vi.mocked(updateItemInDb).mock.calls[0][2]).toMatchObject(saved);
  });

  it("rejects a signed-out user without touching the database", async () => {
    mockSession(null);

    expect(await updateItem(ITEM_ID, INPUT)).toMatchObject({ success: false });
    expect(getItemKind).not.toHaveBeenCalled();
    expect(updateItemInDb).not.toHaveBeenCalled();
  });

  it("returns field errors for invalid input", async () => {
    expect(await updateItem(ITEM_ID, { ...INPUT, title: " ", url: "nope" })).toEqual({
      success: false,
      error: "Check the highlighted fields.",
      fieldErrors: {
        title: ["Title is required"],
        url: ["Enter a valid URL, starting with http:// or https://"],
      },
    });
    expect(updateItemInDb).not.toHaveBeenCalled();
  });

  it("requires content for text items", async () => {
    expect(await updateItem(ITEM_ID, { ...INPUT, content: "  " })).toMatchObject({
      success: false,
      fieldErrors: { content: ["Content is required"] },
    });
    expect(updateItemInDb).not.toHaveBeenCalled();
  });

  it("requires a URL for links", async () => {
    vi.mocked(getItemKind).mockResolvedValue({ contentType: "URL", typeName: "link" });

    expect(await updateItem(ITEM_ID, { ...INPUT, url: null })).toMatchObject({
      success: false,
      fieldErrors: { url: ["URL is required"] },
    });
    expect(updateItemInDb).not.toHaveBeenCalled();
  });

  it("rejects a malformed ID", async () => {
    expect(await updateItem("../users", INPUT)).toEqual(NOT_FOUND);
    expect(getItemKind).not.toHaveBeenCalled();
  });

  it("doesn't save an item that isn't the user's", async () => {
    vi.mocked(getItemKind).mockResolvedValue(null);

    expect(await updateItem(ITEM_ID, INPUT)).toEqual(NOT_FOUND);
    expect(updateItemInDb).not.toHaveBeenCalled();
  });

  it("reports an item that was deleted in the meantime", async () => {
    vi.mocked(updateItemInDb).mockResolvedValue(null);

    expect(await updateItem(ITEM_ID, INPUT)).toEqual(NOT_FOUND);
  });

  it("returns an error when saving fails", async () => {
    vi.mocked(updateItemInDb).mockRejectedValue(new Error("database down"));

    expect(await updateItem(ITEM_ID, INPUT)).toEqual({
      success: false,
      error: "Could not save your changes. Please try again.",
    });
  });
});

describe("deleteItem", () => {
  it("deletes only the signed-in user's item", async () => {
    expect(await deleteItem(ITEM_ID)).toEqual({ success: true, data: { id: ITEM_ID } });
    expect(prisma.item.deleteMany).toHaveBeenCalledExactlyOnceWith({
      where: { id: ITEM_ID, userId: USER_ID },
    });
  });

  it("rejects a signed-out user without touching the database", async () => {
    mockSession(null);

    expect(await deleteItem(ITEM_ID)).toEqual({
      success: false,
      error: "You're signed out. Sign in again to delete this item.",
    });
    expect(prisma.item.deleteMany).not.toHaveBeenCalled();
  });

  it("rejects a malformed ID", async () => {
    expect(await deleteItem("../users")).toEqual(NOT_FOUND);
    expect(prisma.item.deleteMany).not.toHaveBeenCalled();
  });

  it("reports an item that doesn't exist or isn't the user's", async () => {
    vi.mocked(prisma.item.deleteMany).mockResolvedValue({ count: 0 });

    expect(await deleteItem(ITEM_ID)).toEqual(NOT_FOUND);
  });

  it("returns an error when deleting fails", async () => {
    vi.mocked(prisma.item.deleteMany).mockRejectedValue(new Error("database down"));

    expect(await deleteItem(ITEM_ID)).toEqual({
      success: false,
      error: "Could not delete the item. Please try again.",
    });
  });
});
