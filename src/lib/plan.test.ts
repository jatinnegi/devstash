import { beforeEach, describe, expect, it, vi } from "vitest";

async function loadCanUsePro(flag: string | undefined) {
  vi.stubEnv("ENFORCE_PLAN_LIMITS", flag);
  return (await import("@/lib/plan")).canUsePro;
}

describe("canUsePro", () => {
  // The flag is read when the module loads.
  beforeEach(() => vi.resetModules());

  it.each([undefined, "", "false"])("allows everyone when the flag is %j", async (flag) => {
    const canUsePro = await loadCanUsePro(flag);
    expect(canUsePro({ isPro: false })).toBe(true);
  });

  it("only allows Pro users when limits are enforced", async () => {
    const canUsePro = await loadCanUsePro("true");
    expect(canUsePro({ isPro: false })).toBe(false);
    expect(canUsePro({ isPro: true })).toBe(true);
  });
});
