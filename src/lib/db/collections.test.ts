import { describe, expect, it, vi } from "vitest";

import { prisma } from "@/lib/db";
import { createCollection } from "@/lib/db/collections";

vi.mock("@/lib/db", () => ({ prisma: { collection: { create: vi.fn() } } }));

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
