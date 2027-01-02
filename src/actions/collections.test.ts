import { refresh } from "next/cache";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  createCollection,
  deleteCollection,
  setCollectionFavorite,
  updateCollection,
} from "@/actions/collections";
import { auth } from "@/auth";
import {
  createCollection as createCollectionInDb,
  deleteCollection as deleteCollectionInDb,
  setCollectionFavorite as setCollectionFavoriteInDb,
  updateCollection as updateCollectionInDb,
} from "@/lib/db/collections";
import { canAddCollection } from "@/lib/db/usage-limits";

vi.mock("next/cache", () => ({ refresh: vi.fn() }));
vi.mock("@/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/db/usage-limits", () => ({ canAddCollection: vi.fn() }));
vi.mock("@/lib/db/collections", () => ({
  createCollection: vi.fn(),
  deleteCollection: vi.fn(),
  setCollectionFavorite: vi.fn(),
  updateCollection: vi.fn(),
}));

const USER_ID = "user1";
const COLLECTION = { id: "col1", name: "React Patterns" };
const NOT_FOUND = {
  success: false,
  error: "Collection not found. It may have been deleted.",
};
const INPUT = { name: " React Patterns ", description: " Hooks and more " };

function mockSession(session: { user: { id: string; isPro: boolean } } | null) {
  // `auth` has several overloads; the action uses the one that returns the session.
  vi.mocked(auth).mockResolvedValue(session as never);
}

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  mockSession({ user: { id: USER_ID, isPro: false } });
  vi.mocked(canAddCollection).mockResolvedValue(true);
  vi.mocked(createCollectionInDb).mockResolvedValue(COLLECTION);
  vi.mocked(updateCollectionInDb).mockResolvedValue(COLLECTION);
  vi.mocked(deleteCollectionInDb).mockResolvedValue(true);
  vi.mocked(setCollectionFavoriteInDb).mockResolvedValue(true);
});

describe("createCollection", () => {
  it("creates the collection for the signed-in user and returns it", async () => {
    expect(await createCollection(INPUT)).toEqual({ success: true, data: COLLECTION });
    expect(createCollectionInDb).toHaveBeenCalledExactlyOnceWith(USER_ID, {
      name: "React Patterns",
      description: "Hooks and more",
    });
  });

  it("ignores a user ID in the input", async () => {
    await createCollection({ ...INPUT, userId: "user2" } as never);

    const [userId, data] = vi.mocked(createCollectionInDb).mock.calls[0];
    expect(userId).toBe(USER_ID);
    expect(data).not.toHaveProperty("userId");
  });

  it("rejects a signed-out user without touching the database", async () => {
    mockSession(null);

    expect(await createCollection(INPUT)).toEqual({
      success: false,
      error: "You're signed out. Sign in again to create this collection.",
    });
    expect(createCollectionInDb).not.toHaveBeenCalled();
  });

  it("returns field errors for invalid input", async () => {
    expect(await createCollection({ ...INPUT, name: " " })).toEqual({
      success: false,
      error: "Check the highlighted fields.",
      fieldErrors: { name: ["Name is required"] },
    });
    expect(createCollectionInDb).not.toHaveBeenCalled();
  });

  it("refuses a collection when the Free plan's limit is reached", async () => {
    vi.mocked(canAddCollection).mockResolvedValue(false);

    expect(await createCollection(INPUT)).toEqual({
      success: false,
      error: "The Free plan includes 3 collections. Upgrade to Pro to add more.",
      upgradeRequired: true,
    });
    expect(canAddCollection).toHaveBeenCalledExactlyOnceWith(
      USER_ID,
      expect.objectContaining({ isPro: false }),
    );
    expect(createCollectionInDb).not.toHaveBeenCalled();
  });

  it("returns an error when creating fails", async () => {
    vi.mocked(createCollectionInDb).mockRejectedValue(new Error("database down"));

    expect(await createCollection(INPUT)).toEqual({
      success: false,
      error: "Could not create the collection. Please try again.",
    });
  });
});

describe("updateCollection", () => {
  it("still saves a collection above the Free plan's limit", async () => {
    vi.mocked(canAddCollection).mockResolvedValue(false);

    expect(await updateCollection("col1", INPUT)).toEqual({ success: true, data: COLLECTION });
  });

  it("saves the trimmed fields for the signed-in user and returns the collection", async () => {
    expect(await updateCollection("col1", INPUT)).toEqual({ success: true, data: COLLECTION });
    expect(updateCollectionInDb).toHaveBeenCalledExactlyOnceWith(USER_ID, "col1", {
      name: "React Patterns",
      description: "Hooks and more",
    });
  });

  it("clears a blank description", async () => {
    await updateCollection("col1", { ...INPUT, description: " " });

    expect(vi.mocked(updateCollectionInDb).mock.calls[0][2].description).toBeNull();
  });

  it("rejects a signed-out user without touching the database", async () => {
    mockSession(null);

    expect(await updateCollection("col1", INPUT)).toEqual({
      success: false,
      error: "You're signed out. Sign in again to save your changes.",
    });
    expect(updateCollectionInDb).not.toHaveBeenCalled();
  });

  it("rejects a malformed ID without touching the database", async () => {
    expect(await updateCollection("../users", INPUT)).toEqual(NOT_FOUND);
    expect(updateCollectionInDb).not.toHaveBeenCalled();
  });

  it("returns field errors for invalid input", async () => {
    expect(await updateCollection("col1", { ...INPUT, name: " " })).toEqual({
      success: false,
      error: "Check the highlighted fields.",
      fieldErrors: { name: ["Name is required"] },
    });
    expect(updateCollectionInDb).not.toHaveBeenCalled();
  });

  it("reports a missing collection or one of another user as not found", async () => {
    vi.mocked(updateCollectionInDb).mockResolvedValue(null);

    expect(await updateCollection("col1", INPUT)).toEqual(NOT_FOUND);
  });

  it("returns an error when saving fails", async () => {
    vi.mocked(updateCollectionInDb).mockRejectedValue(new Error("database down"));

    expect(await updateCollection("col1", INPUT)).toEqual({
      success: false,
      error: "Could not save your changes. Please try again.",
    });
  });
});

describe("deleteCollection", () => {
  it("deletes the signed-in user's collection", async () => {
    expect(await deleteCollection("col1")).toEqual({ success: true, data: { id: "col1" } });
    expect(deleteCollectionInDb).toHaveBeenCalledExactlyOnceWith(USER_ID, "col1");
  });

  it("rejects a signed-out user without touching the database", async () => {
    mockSession(null);

    expect(await deleteCollection("col1")).toEqual({
      success: false,
      error: "You're signed out. Sign in again to delete this collection.",
    });
    expect(deleteCollectionInDb).not.toHaveBeenCalled();
  });

  it("rejects a malformed ID without touching the database", async () => {
    expect(await deleteCollection("../users")).toEqual(NOT_FOUND);
    expect(deleteCollectionInDb).not.toHaveBeenCalled();
  });

  it("reports a missing collection or one of another user as not found", async () => {
    vi.mocked(deleteCollectionInDb).mockResolvedValue(false);

    expect(await deleteCollection("col1")).toEqual(NOT_FOUND);
  });

  it("returns an error when deleting fails", async () => {
    vi.mocked(deleteCollectionInDb).mockRejectedValue(new Error("database down"));

    expect(await deleteCollection("col1")).toEqual({
      success: false,
      error: "Could not delete the collection. Please try again.",
    });
  });
});

describe("setCollectionFavorite", () => {
  const FAILED = { success: false, error: "Could not change your favorites. Please try again." };

  it.each([true, false])("saves %s for the signed-in user and refreshes the page", async (value) => {
    expect(await setCollectionFavorite("col1", value)).toEqual({ success: true, data: { isFavorite: value } });
    expect(setCollectionFavoriteInDb).toHaveBeenCalledExactlyOnceWith(USER_ID, "col1", value);
    expect(refresh).toHaveBeenCalledOnce();
  });

  it("rejects a signed-out user without touching the database", async () => {
    mockSession(null);

    expect(await setCollectionFavorite("col1", true)).toEqual({
      success: false,
      error: "You're signed out. Sign in again to change your favorites.",
    });
    expect(setCollectionFavoriteInDb).not.toHaveBeenCalled();
  });

  it("rejects a malformed ID without touching the database", async () => {
    expect(await setCollectionFavorite("../users", true)).toEqual(NOT_FOUND);
    expect(setCollectionFavoriteInDb).not.toHaveBeenCalled();
  });

  it("rejects a value that isn't a boolean", async () => {
    expect(await setCollectionFavorite("col1", "yes" as never)).toEqual(FAILED);
    expect(setCollectionFavoriteInDb).not.toHaveBeenCalled();
  });

  it("reports a missing collection or one of another user as not found", async () => {
    vi.mocked(setCollectionFavoriteInDb).mockResolvedValue(false);

    expect(await setCollectionFavorite("col1", true)).toEqual(NOT_FOUND);
    expect(refresh).not.toHaveBeenCalled();
  });

  it("returns an error when saving fails", async () => {
    vi.mocked(setCollectionFavoriteInDb).mockRejectedValue(new Error("database down"));

    expect(await setCollectionFavorite("col1", true)).toEqual(FAILED);
    expect(refresh).not.toHaveBeenCalled();
  });
});
