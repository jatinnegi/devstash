import { beforeEach, describe, expect, it, vi } from "vitest";

import { prisma } from "@/lib/db";
import { getSearchItems } from "@/lib/db/search";
import { getUserPlan } from "@/lib/db/user";
import { canUsePro } from "@/lib/plan";

vi.mock("@/lib/db", () => ({ prisma: { item: { findMany: vi.fn() }, $queryRaw: vi.fn() } }));
vi.mock("@/lib/db/user", () => ({ getUserPlan: vi.fn() }));
vi.mock("@/lib/plan", () => ({ canUsePro: vi.fn() }));

const SNIPPET = { id: "type1", name: "snippet", slug: "snippets", icon: "Code", color: "#3b82f6" };

describe("getSearchItems", () => {
  beforeEach(() => {
    vi.mocked(prisma.item.findMany).mockResolvedValue([
      { id: "item1", title: "useAuth Hook", itemType: SNIPPET, tags: [{ name: "auth" }] },
      { id: "item2", title: "Logo", itemType: SNIPPET, tags: [] },
    ] as never);
    vi.mocked(prisma.$queryRaw).mockResolvedValue([
      { id: "item1", preview: "const a = 1;\n\n  const b = 2;\n" },
    ]);
    vi.mocked(getUserPlan).mockResolvedValue({ isPro: false });
    vi.mocked(canUsePro).mockReturnValue(true);
  });

  it("returns the items with plain tags and a content preview on one line", async () => {
    expect(await getSearchItems("user1")).toEqual([
      {
        id: "item1",
        title: "useAuth Hook",
        itemType: SNIPPET,
        tags: ["auth"],
        contentPreview: "const a = 1; const b = 2;",
      },
      { id: "item2", title: "Logo", itemType: SNIPPET, tags: [], contentPreview: null },
    ]);
  });

  it("only reads the user's own items and previews", async () => {
    await getSearchItems("user1");

    expect(prisma.item.findMany).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ where: { userId: "user1" } }),
    );
    const [sql, ...values] = vi.mocked(prisma.$queryRaw).mock.calls[0];
    expect((sql as TemplateStringsArray).join("?")).toContain('WHERE "userId" = ?');
    expect(values).toContain("user1");
  });

  it("doesn't load any content without access to Pro features", async () => {
    vi.mocked(canUsePro).mockReturnValue(false);

    const items = await getSearchItems("user1");

    expect(items.map((item) => item.contentPreview)).toEqual([null, null]);
    expect(getUserPlan).toHaveBeenCalledExactlyOnceWith("user1");
    expect(canUsePro).toHaveBeenCalledWith({ isPro: false });
    expect(prisma.$queryRaw).not.toHaveBeenCalled();
  });
});
