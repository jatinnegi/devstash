import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { hashToken } from "@/lib/auth-tokens";

const upstash = vi.hoisted(() => ({ limit: vi.fn() }));

vi.mock("@upstash/redis", () => ({ Redis: class {} }));
vi.mock("@upstash/ratelimit", () => ({
  Ratelimit: class {
    static slidingWindow() {}
    private prefix: string;

    constructor({ prefix }: { prefix: string }) {
      this.prefix = prefix;
    }

    limit(key: string) {
      return upstash.limit(this.prefix, key);
    }
  },
}));

const IP_PREFIX = "devstash:rate-limit:signIn:ip";
const ACCOUNT_PREFIX = "devstash:rate-limit:signIn:account";
const KEYS = { ip: "203.0.113.1", account: "demo@devstash.io" };
const NOW = new Date("2026-01-01T00:00:00Z");

// Imported again for each test, because the module keeps its Redis client and limiters.
async function importRateLimit() {
  vi.resetModules();
  return import("@/lib/rate-limit");
}

describe("checkRateLimit", () => {
  beforeEach(() => {
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "https://redis.example");
    vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "token");
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(console, "warn").mockImplementation(() => {});
  });

  it("checks the IP and then the account, both with hashed keys", async () => {
    upstash.limit.mockResolvedValue({ success: true, remaining: 1, reset: 1 });
    const { checkRateLimit } = await importRateLimit();

    await checkRateLimit("signIn", KEYS);

    expect(upstash.limit.mock.calls).toEqual([
      [IP_PREFIX, hashToken(KEYS.ip)],
      [ACCOUNT_PREFIX, hashToken(KEYS.account)],
    ]);
  });

  it("returns the limit with the fewest attempts left", async () => {
    upstash.limit
      .mockResolvedValueOnce({ success: true, remaining: 19, reset: 100 })
      .mockResolvedValueOnce({ success: true, remaining: 4, reset: 200 });
    const { checkRateLimit } = await importRateLimit();

    expect(await checkRateLimit("signIn", KEYS)).toEqual({
      success: true,
      remaining: 4,
      reset: 200,
    });
  });

  it("doesn't count a blocked IP against the account", async () => {
    upstash.limit.mockResolvedValue({ success: false, remaining: 0, reset: 100 });
    const { checkRateLimit } = await importRateLimit();

    expect(await checkRateLimit("signIn", KEYS)).toMatchObject({ success: false, reset: 100 });
    expect(upstash.limit).toHaveBeenCalledOnce();
  });

  it("denies the request when only the account limit is reached", async () => {
    upstash.limit
      .mockResolvedValueOnce({ success: true, remaining: 10, reset: 100 })
      .mockResolvedValueOnce({ success: false, remaining: 0, reset: 200 });
    const { checkRateLimit } = await importRateLimit();

    expect(await checkRateLimit("signIn", KEYS)).toMatchObject({ success: false, reset: 200 });
  });

  it("allows the request when Upstash fails", async () => {
    upstash.limit.mockRejectedValue(new Error("unreachable"));
    const { checkRateLimit } = await importRateLimit();

    expect(await checkRateLimit("signIn", KEYS)).toMatchObject({ success: true });
  });

  it("allows the request when Upstash is not configured", async () => {
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "");
    const { checkRateLimit } = await importRateLimit();

    expect(await checkRateLimit("signIn", KEYS)).toMatchObject({ success: true });
    expect(upstash.limit).not.toHaveBeenCalled();
  });
});

describe("getClientIp", () => {
  it.each([
    ["203.0.113.1, 10.0.0.1", "203.0.113.1"],
    [" 203.0.113.1 ", "203.0.113.1"],
    ["", "unknown"],
  ])("reads %j as %s", async (header, expected) => {
    const { getClientIp } = await importRateLimit();
    expect(getClientIp(new Headers({ "x-forwarded-for": header }))).toBe(expected);
  });

  it("returns unknown without the header", async () => {
    const { getClientIp } = await importRateLimit();
    expect(getClientIp(new Headers())).toBe("unknown");
  });
});

describe("retry time", () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: NOW });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("rounds the wait up to whole seconds, with a minimum of 1", async () => {
    const { getRetryAfterSeconds } = await importRateLimit();
    expect(getRetryAfterSeconds(NOW.getTime() + 1_500)).toBe(2);
    expect(getRetryAfterSeconds(NOW.getTime() - 5_000)).toBe(1);
  });

  it("survives the round trip through the sign-in error code", async () => {
    const { createRateLimitCode, parseRateLimitCode } = await importRateLimit();
    expect(parseRateLimitCode(createRateLimitCode(NOW.getTime() + 90_000))).toBe(90);
  });

  it.each([null, "credentials", "email_not_verified"])(
    "returns null for the code %j",
    async (code) => {
      const { parseRateLimitCode } = await importRateLimit();
      expect(parseRateLimitCode(code)).toBeNull();
    },
  );
});

describe("getRateLimitMessage", () => {
  it.each([
    [60, "1 minute."],
    [61, "2 minutes."],
  ])("rounds %i seconds up to minutes", async (seconds, expected) => {
    const { getRateLimitMessage } = await importRateLimit();
    expect(getRateLimitMessage(seconds)).toBe(`Too many attempts. Please try again in ${expected}`);
  });
});
