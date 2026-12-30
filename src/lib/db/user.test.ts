import { describe, expect, it, vi } from "vitest";

import { prisma } from "@/lib/db";
import { getEditorPreferences } from "@/lib/db/user";
import { DEFAULT_EDITOR_PREFERENCES } from "@/lib/editor-preferences";

vi.mock("@/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/db", () => ({ prisma: { user: { findUnique: vi.fn() } } }));

function mockUser(user: { editorPreferences: unknown } | null) {
  vi.mocked(prisma.user.findUnique).mockResolvedValue(user as never);
}

describe("getEditorPreferences", () => {
  it("returns the user's saved preferences", async () => {
    const saved = { ...DEFAULT_EDITOR_PREFERENCES, fontSize: 18, theme: "github-light" };
    mockUser({ editorPreferences: saved });

    expect(await getEditorPreferences("user1")).toEqual(saved);
    expect(prisma.user.findUnique).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ where: { id: "user1" } }),
    );
  });

  it.each([{ editorPreferences: null }, null])("returns the defaults for %j", async (user) => {
    mockUser(user);

    expect(await getEditorPreferences("user1")).toEqual(DEFAULT_EDITOR_PREFERENCES);
  });
});
