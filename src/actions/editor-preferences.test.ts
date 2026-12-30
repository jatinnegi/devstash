import { beforeEach, describe, expect, it, vi } from "vitest";

import { updateEditorPreferences } from "@/actions/editor-preferences";
import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import type { EditorPreferences } from "@/lib/editor-preferences";

vi.mock("@/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/db", () => ({ prisma: { user: { update: vi.fn() } } }));

const USER_ID = "user1";
const PREFERENCES: EditorPreferences = {
  fontSize: 16,
  tabSize: 4,
  wordWrap: false,
  minimap: true,
  theme: "solarized-dark",
};

function mockSession(session: { user: { id: string } } | null) {
  // `auth` has several overloads; the action uses the one that returns the session.
  vi.mocked(auth).mockResolvedValue(session as never);
}

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  mockSession({ user: { id: USER_ID } });
});

describe("updateEditorPreferences", () => {
  it("saves the preferences of the signed-in user and returns them", async () => {
    expect(await updateEditorPreferences(PREFERENCES)).toEqual({
      success: true,
      data: PREFERENCES,
    });
    expect(prisma.user.update).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        where: { id: USER_ID },
        data: { editorPreferences: PREFERENCES },
      }),
    );
  });

  it("ignores a user ID and unknown fields in the input", async () => {
    await updateEditorPreferences({ ...PREFERENCES, userId: "user2", isPro: true } as never);

    expect(prisma.user.update).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        where: { id: USER_ID },
        data: { editorPreferences: PREFERENCES },
      }),
    );
  });

  it("rejects a signed-out user without touching the database", async () => {
    mockSession(null);

    expect(await updateEditorPreferences(PREFERENCES)).toEqual({
      success: false,
      error: "You're signed out. Sign in again to save your preferences.",
    });
    expect(prisma.user.update).not.toHaveBeenCalled();
  });

  it.each([{ ...PREFERENCES, fontSize: 99 }, { theme: "vs" }, null])(
    "rejects invalid input %j",
    async (input) => {
      expect(await updateEditorPreferences(input as never)).toEqual({
        success: false,
        error: "These editor preferences aren't valid.",
      });
      expect(prisma.user.update).not.toHaveBeenCalled();
    },
  );

  it("returns an error when saving fails", async () => {
    vi.mocked(prisma.user.update).mockRejectedValue(new Error("database down"));

    expect(await updateEditorPreferences(PREFERENCES)).toEqual({
      success: false,
      error: "Could not save your preferences. Please try again.",
    });
  });
});
