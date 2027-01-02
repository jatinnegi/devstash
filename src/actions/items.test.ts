import { refresh } from "next/cache";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  createItem,
  deleteItem,
  setItemFavorite,
  toggleItemPin,
  updateItem,
} from "@/actions/items";
import { auth } from "@/auth";
import { ownsCollections } from "@/lib/db/collections";
import {
  createItem as createItemInDb,
  deleteItem as deleteItemInDb,
  getItemKind,
  isFileSaved,
  setItemFavorite as setItemFavoriteInDb,
  setItemPinned,
  updateItem as updateItemInDb,
} from "@/lib/db/items";
import { canAddItem } from "@/lib/db/usage-limits";
import { canUsePro } from "@/lib/plan";
import { deleteStoredFile, getStoredFileInfo } from "@/lib/r2";
import type { CreateItemInput } from "@/lib/validations/items";

vi.mock("next/cache", () => ({ refresh: vi.fn() }));
vi.mock("@/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/r2", () => ({ deleteStoredFile: vi.fn(), getStoredFileInfo: vi.fn() }));
vi.mock("@/lib/plan", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/plan")>()),
  canUsePro: vi.fn(),
}));
vi.mock("@/lib/db/usage-limits", () => ({ canAddItem: vi.fn() }));
vi.mock("@/lib/db/collections", () => ({ ownsCollections: vi.fn() }));
vi.mock("@/lib/db/items", () => ({
  createItem: vi.fn(),
  deleteItem: vi.fn(),
  getItemKind: vi.fn(),
  isFileSaved: vi.fn(),
  setItemFavorite: vi.fn(),
  setItemPinned: vi.fn(),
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
const COLLECTION_ERROR = {
  success: false,
  error: "Check the highlighted fields.",
  fieldErrors: { collectionIds: ["A collection no longer exists. Remove it and try again."] },
};
const NOT_FOUND = { success: false, error: "Item not found. It may have been deleted." };

function mockSession(session: { user: { id: string; isPro: boolean } } | null) {
  // `auth` has several overloads; the action uses the one that returns the session.
  vi.mocked(auth).mockResolvedValue(session as never);
}

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  mockSession({ user: { id: USER_ID, isPro: false } });
  vi.mocked(canUsePro).mockReturnValue(true);
  vi.mocked(canAddItem).mockResolvedValue(true);
  vi.mocked(ownsCollections).mockResolvedValue(true);
  vi.mocked(getItemKind).mockResolvedValue({ contentType: "TEXT", typeName: "snippet" });
  vi.mocked(createItemInDb).mockResolvedValue(ITEM as never);
  vi.mocked(updateItemInDb).mockResolvedValue(ITEM as never);
  vi.mocked(deleteItemInDb).mockResolvedValue({ fileKey: null });
  vi.mocked(setItemFavoriteInDb).mockResolvedValue(true);
  vi.mocked(setItemPinned).mockResolvedValue(true);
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
    expect(await createItem({ ...INPUT, type: "custom" as never, title: " " })).toEqual({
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

  it("adds the item to the chosen collections of the user", async () => {
    await createItem({ ...INPUT, type: "snippet", collectionIds: ["col1", "col2"] });

    expect(ownsCollections).toHaveBeenCalledWith(USER_ID, ["col1", "col2"]);
    expect(vi.mocked(createItemInDb).mock.calls[0][2]).toMatchObject({
      collectionIds: ["col1", "col2"],
    });
  });

  it("doesn't create an item in a collection that isn't the user's", async () => {
    vi.mocked(ownsCollections).mockResolvedValue(false);

    expect(await createItem({ ...INPUT, type: "snippet", collectionIds: ["col9"] })).toEqual(
      COLLECTION_ERROR,
    );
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

describe("createItem with a file", () => {
  const FILE_KEY = `${USER_ID}/abc.pdf`;
  const FILE_INPUT: CreateItemInput = {
    type: "file",
    title: "Report",
    tags: [],
    file: { key: FILE_KEY, name: "Report.pdf" },
    collectionIds: ["col1"],
  };

  beforeEach(() => {
    vi.mocked(getStoredFileInfo).mockResolvedValue({ contentType: "application/pdf", size: 2048 });
    vi.mocked(isFileSaved).mockResolvedValue(false);
  });

  async function expectFileError(input: CreateItemInput, message: string) {
    expect(await createItem(input)).toEqual({
      success: false,
      error: "Check the highlighted fields.",
      fieldErrors: { file: [message] },
    });
    expect(createItemInDb).not.toHaveBeenCalled();
  }

  it("saves the key, name and real size of the stored file", async () => {
    expect(await createItem(FILE_INPUT)).toEqual({ success: true, data: ITEM });
    expect(getStoredFileInfo).toHaveBeenCalledWith(FILE_KEY);
    expect(isFileSaved).toHaveBeenCalledWith(USER_ID, FILE_KEY);

    const [userId, kind, data] = vi.mocked(createItemInDb).mock.calls[0];
    expect(userId).toBe(USER_ID);
    expect(kind).toEqual({ contentType: "FILE", typeName: "file" });
    expect(data).toMatchObject({
      title: "Report",
      content: undefined,
      url: undefined,
      fileUrl: FILE_KEY,
      fileName: "Report.pdf",
      fileSize: 2048,
      collectionIds: ["col1"],
    });
  });

  it("requires a file", async () => {
    await expectFileError({ ...FILE_INPUT, file: undefined }, "Choose a file");
  });

  it.each(["user2/abc.pdf", "user10/abc.pdf", "abc.pdf"])(
    "rejects the key %s of someone else without reading the file",
    async (key) => {
      await expectFileError(
        { ...FILE_INPUT, file: { key, name: "Report.pdf" } },
        "The upload wasn't found. Remove the file and choose it again.",
      );
      expect(getStoredFileInfo).not.toHaveBeenCalled();
    },
  );

  it("rejects a file that was never uploaded", async () => {
    vi.mocked(getStoredFileInfo).mockResolvedValue(null);

    await expectFileError(
      FILE_INPUT,
      "The upload wasn't found. Remove the file and choose it again.",
    );
  });

  it("rejects a file that another item already uses", async () => {
    vi.mocked(isFileSaved).mockResolvedValue(true);

    await expectFileError(FILE_INPUT, "This file is already saved as an item.");
  });

  it("checks the stored file, not what the browser said", async () => {
    vi.mocked(getStoredFileInfo).mockResolvedValue({
      contentType: "application/pdf",
      size: 11 * 1024 * 1024,
    });
    await expectFileError(FILE_INPUT, "This file is too large. The limit is 10 MB.");

    vi.mocked(getStoredFileInfo).mockResolvedValue({ contentType: "text/html", size: 10 });
    await expectFileError(FILE_INPUT, "The file's type doesn't match its extension.");
  });

  it("ignores a file sent for another type", async () => {
    await createItem({ ...FILE_INPUT, type: "note", content: "Text" });

    expect(getStoredFileInfo).not.toHaveBeenCalled();
    expect(vi.mocked(createItemInDb).mock.calls[0][2]).not.toHaveProperty("fileUrl");
  });

  it("returns an error when the storage can't be reached", async () => {
    vi.mocked(getStoredFileInfo).mockRejectedValue(new Error("storage down"));

    expect(await createItem(FILE_INPUT)).toEqual({
      success: false,
      error: "Could not create the item. Please try again.",
    });
    expect(createItemInDb).not.toHaveBeenCalled();
  });
});

describe("createItem on the Free plan", () => {
  const LIMIT_ERROR = {
    success: false,
    error: "The Free plan includes 50 items. Upgrade to Pro to add more.",
    upgradeRequired: true,
  };

  beforeEach(() => {
    vi.mocked(canUsePro).mockReturnValue(false);
  });

  it("creates an item below the limit", async () => {
    expect(await createItem({ ...INPUT, type: "snippet" })).toEqual({ success: true, data: ITEM });
    expect(canAddItem).toHaveBeenCalledExactlyOnceWith(
      USER_ID,
      expect.objectContaining({ isPro: false }),
    );
  });

  it("refuses an item when the limit is reached", async () => {
    vi.mocked(canAddItem).mockResolvedValue(false);

    expect(await createItem({ ...INPUT, type: "snippet" })).toEqual(LIMIT_ERROR);
    expect(createItemInDb).not.toHaveBeenCalled();
  });

  it.each(["file", "image"] as const)("refuses a %s without reading the file", async (type) => {
    const file = { key: `${USER_ID}/abc.pdf`, name: "Report.pdf" };

    expect(await createItem({ type, title: "Report", tags: [], file })).toEqual({
      success: false,
      error: "Files and images need the Pro plan.",
      upgradeRequired: true,
    });
    expect(getStoredFileInfo).not.toHaveBeenCalled();
    expect(createItemInDb).not.toHaveBeenCalled();
  });

  it("still saves and deletes existing items above the limit", async () => {
    vi.mocked(canAddItem).mockResolvedValue(false);

    expect(await updateItem(ITEM_ID, INPUT)).toMatchObject({ success: true });
    expect(await deleteItem(ITEM_ID)).toMatchObject({ success: true });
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

  it.each(["snippet", "file"])("saves the chosen collections of a %s", async (typeName) => {
    const contentType = typeName === "file" ? "FILE" : "TEXT";
    vi.mocked(getItemKind).mockResolvedValue({ contentType, typeName });

    await updateItem(ITEM_ID, { ...INPUT, collectionIds: ["col1", "col2"] });

    expect(ownsCollections).toHaveBeenCalledWith(USER_ID, ["col1", "col2"]);
    expect(vi.mocked(updateItemInDb).mock.calls[0][2]).toMatchObject({
      collectionIds: ["col1", "col2"],
    });
  });

  it("doesn't add the item to a collection that isn't the user's", async () => {
    vi.mocked(ownsCollections).mockResolvedValue(false);

    expect(await updateItem(ITEM_ID, { ...INPUT, collectionIds: ["col9"] })).toEqual(
      COLLECTION_ERROR,
    );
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
    expect(deleteItemInDb).toHaveBeenCalledExactlyOnceWith(USER_ID, ITEM_ID);
    expect(deleteStoredFile).not.toHaveBeenCalled();
  });

  it("also deletes the item's file", async () => {
    vi.mocked(deleteItemInDb).mockResolvedValue({ fileKey: "user1/abc.pdf" });

    expect(await deleteItem(ITEM_ID)).toEqual({ success: true, data: { id: ITEM_ID } });
    expect(deleteStoredFile).toHaveBeenCalledExactlyOnceWith("user1/abc.pdf");
  });

  it("still succeeds when only the file can't be deleted", async () => {
    vi.mocked(deleteItemInDb).mockResolvedValue({ fileKey: "user1/abc.pdf" });
    vi.mocked(deleteStoredFile).mockRejectedValue(new Error("storage down"));

    expect(await deleteItem(ITEM_ID)).toEqual({ success: true, data: { id: ITEM_ID } });
    expect(console.error).toHaveBeenCalled();
  });

  it("rejects a signed-out user without touching the database", async () => {
    mockSession(null);

    expect(await deleteItem(ITEM_ID)).toEqual({
      success: false,
      error: "You're signed out. Sign in again to delete this item.",
    });
    expect(deleteItemInDb).not.toHaveBeenCalled();
  });

  it("rejects a malformed ID", async () => {
    expect(await deleteItem("../users")).toEqual(NOT_FOUND);
    expect(deleteItemInDb).not.toHaveBeenCalled();
  });

  it("reports an item that doesn't exist or isn't the user's", async () => {
    vi.mocked(deleteItemInDb).mockResolvedValue(null);

    expect(await deleteItem(ITEM_ID)).toEqual(NOT_FOUND);
    expect(deleteStoredFile).not.toHaveBeenCalled();
  });

  it("returns an error when deleting fails", async () => {
    vi.mocked(deleteItemInDb).mockRejectedValue(new Error("database down"));

    expect(await deleteItem(ITEM_ID)).toEqual({
      success: false,
      error: "Could not delete the item. Please try again.",
    });
  });
});

describe("setItemFavorite", () => {
  const FAILED = { success: false, error: "Could not change your favorites. Please try again." };

  it.each([true, false])("saves %s for the signed-in user and refreshes the page", async (value) => {
    expect(await setItemFavorite(ITEM_ID, value)).toEqual({ success: true, data: { isFavorite: value } });
    expect(setItemFavoriteInDb).toHaveBeenCalledExactlyOnceWith(USER_ID, ITEM_ID, value);
    expect(refresh).toHaveBeenCalledOnce();
  });

  it("rejects a signed-out user without touching the database", async () => {
    mockSession(null);

    expect(await setItemFavorite(ITEM_ID, true)).toEqual({
      success: false,
      error: "You're signed out. Sign in again to change your favorites.",
    });
    expect(setItemFavoriteInDb).not.toHaveBeenCalled();
  });

  it("rejects a malformed ID without touching the database", async () => {
    expect(await setItemFavorite("../users", true)).toEqual(NOT_FOUND);
    expect(setItemFavoriteInDb).not.toHaveBeenCalled();
  });

  it("rejects a value that isn't a boolean", async () => {
    expect(await setItemFavorite(ITEM_ID, "yes" as never)).toEqual(FAILED);
    expect(setItemFavoriteInDb).not.toHaveBeenCalled();
  });

  it("reports an item that doesn't exist or isn't the user's as not found", async () => {
    vi.mocked(setItemFavoriteInDb).mockResolvedValue(false);

    expect(await setItemFavorite(ITEM_ID, true)).toEqual(NOT_FOUND);
    expect(refresh).not.toHaveBeenCalled();
  });

  it("returns an error when saving fails", async () => {
    vi.mocked(setItemFavoriteInDb).mockRejectedValue(new Error("database down"));

    expect(await setItemFavorite(ITEM_ID, true)).toEqual(FAILED);
    expect(refresh).not.toHaveBeenCalled();
  });
});

describe("toggleItemPin", () => {
  const FAILED = { success: false, error: "Could not change your pinned items. Please try again." };

  it.each([true, false])("saves %s for the signed-in user and refreshes the page", async (value) => {
    expect(await toggleItemPin(ITEM_ID, value)).toEqual({ success: true, data: { isPinned: value } });
    expect(setItemPinned).toHaveBeenCalledExactlyOnceWith(USER_ID, ITEM_ID, value);
    expect(refresh).toHaveBeenCalledOnce();
  });

  it("rejects a signed-out user without touching the database", async () => {
    mockSession(null);

    expect(await toggleItemPin(ITEM_ID, true)).toEqual({
      success: false,
      error: "You're signed out. Sign in again to change your pinned items.",
    });
    expect(setItemPinned).not.toHaveBeenCalled();
  });

  it("rejects a malformed ID without touching the database", async () => {
    expect(await toggleItemPin("../users", true)).toEqual(NOT_FOUND);
    expect(setItemPinned).not.toHaveBeenCalled();
  });

  it("rejects a value that isn't a boolean", async () => {
    expect(await toggleItemPin(ITEM_ID, "yes" as never)).toEqual(FAILED);
    expect(setItemPinned).not.toHaveBeenCalled();
  });

  it("reports an item that doesn't exist or isn't the user's as not found", async () => {
    vi.mocked(setItemPinned).mockResolvedValue(false);

    expect(await toggleItemPin(ITEM_ID, true)).toEqual(NOT_FOUND);
    expect(refresh).not.toHaveBeenCalled();
  });

  it("returns an error when saving fails", async () => {
    vi.mocked(setItemPinned).mockRejectedValue(new Error("database down"));

    expect(await toggleItemPin(ITEM_ID, true)).toEqual(FAILED);
    expect(refresh).not.toHaveBeenCalled();
  });
});
