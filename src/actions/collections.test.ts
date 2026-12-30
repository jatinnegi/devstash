import { beforeEach, describe, expect, it, vi } from "vitest";

import { createCollection } from "@/actions/collections";
import { auth } from "@/auth";
import { createCollection as createCollectionInDb } from "@/lib/db/collections";

vi.mock("@/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/db/collections", () => ({ createCollection: vi.fn() }));

const USER_ID = "user1";
const COLLECTION = { id: "col1", name: "React Patterns" };
const INPUT = { name: " React Patterns ", description: " Hooks and more " };

function mockSession(session: { user: { id: string } } | null) {
  // `auth` has several overloads; the action uses the one that returns the session.
  vi.mocked(auth).mockResolvedValue(session as never);
}

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  mockSession({ user: { id: USER_ID } });
  vi.mocked(createCollectionInDb).mockResolvedValue(COLLECTION);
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

  it("returns an error when creating fails", async () => {
    vi.mocked(createCollectionInDb).mockRejectedValue(new Error("database down"));

    expect(await createCollection(INPUT)).toEqual({
      success: false,
      error: "Could not create the collection. Please try again.",
    });
  });
});
