import { beforeEach, describe, expect, it, vi } from "vitest";

import { prisma } from "@/lib/db";

vi.mock("@/lib/db", () => ({
  prisma: { item: { count: vi.fn() }, collection: { count: vi.fn() } },
}));

const USER_ID = "user1";
const FREE = { isPro: false };
const PRO = { isPro: true };

describe.each([
  { name: "canAddItem", model: "item", limit: 50 },
  { name: "canAddCollection", model: "collection", limit: 3 },
] as const)("$name", ({ name, model, limit }) => {
  // Typed as one of the two mocks, because their signatures differ.
  const count = prisma[model].count as unknown as ReturnType<typeof vi.fn>;

  async function canAdd(user: { isPro: boolean }, flag: string | undefined = "true") {
    vi.stubEnv("ENFORCE_PLAN_LIMITS", flag);
    return (await import("@/lib/db/usage-limits"))[name](USER_ID, user);
  }

  // `plan.ts` reads the flag when it loads.
  beforeEach(() => vi.resetModules());

  it.each([
    { case: "below the limit", current: limit - 1, allowed: true },
    { case: "at the limit", current: limit, allowed: false },
    { case: "above the limit after a downgrade", current: limit + 1, allowed: false },
  ])("returns $allowed for a Free user $case", async ({ current, allowed }) => {
    count.mockResolvedValue(current);

    expect(await canAdd(FREE)).toBe(allowed);
  });

  it("only counts the user's own rows", async () => {
    count.mockResolvedValue(0);

    await canAdd(FREE);

    expect(count).toHaveBeenCalledExactlyOnceWith({ where: { userId: USER_ID } });
  });

  it("allows Pro users without counting", async () => {
    expect(await canAdd(PRO)).toBe(true);
    expect(count).not.toHaveBeenCalled();
  });

  it.each(["false", "", "TRUE"])(
    "allows everyone without counting when the flag is %j",
    async (flag) => {
      expect(await canAdd(FREE, flag)).toBe(true);
      expect(count).not.toHaveBeenCalled();
    },
  );

  it("passes on a database error", async () => {
    count.mockRejectedValue(new Error("Database unreachable"));

    await expect(canAdd(FREE)).rejects.toThrow("Database unreachable");
  });
});
