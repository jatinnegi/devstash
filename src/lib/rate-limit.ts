import "server-only";

import { Ratelimit, type Duration } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

import { hashToken } from "@/lib/auth-tokens";

interface Limit {
  attempts: number;
  window: Duration;
}

// `account` is keyed by email, or by user ID for `changePassword`.
const RATE_LIMITS = {
  signIn: { ip: { attempts: 20, window: "15 m" }, account: { attempts: 5, window: "15 m" } },
  register: { ip: { attempts: 3, window: "1 h" } },
  forgotPassword: { ip: { attempts: 3, window: "1 h" }, account: { attempts: 3, window: "1 h" } },
  resetPassword: { ip: { attempts: 5, window: "15 m" } },
  resendVerification: {
    ip: { attempts: 10, window: "15 m" },
    account: { attempts: 3, window: "15 m" },
  },
  changePassword: { account: { attempts: 5, window: "15 m" } },
} as const satisfies Record<string, { ip?: Limit; account?: Limit }>;

type RateLimits = typeof RATE_LIMITS;
type RateLimitAction = keyof RateLimits;
type LimitKind = "ip" | "account";
/** The keys an action needs: exactly the ones it has a limit for. */
type RateLimitKeys<A extends RateLimitAction> = { [K in keyof RateLimits[A]]: string };

export interface RateLimitResult {
  success: boolean;
  remaining: number;
  /** Unix time in milliseconds when the limit resets. */
  reset: number;
}

const ALLOWED: RateLimitResult = { success: true, remaining: Infinity, reset: 0 };
// How long a request may wait for Upstash before it is allowed through.
const TIMEOUT_MS = 2_000;

let redis: Redis | undefined;
let warnedMissingConfig = false;
// Kept between requests, so already blocked keys are refused without calling Upstash.
const limiters = new Map<string, Ratelimit>();

function getRedis() {
  if (!redis) {
    const url = process.env.UPSTASH_REDIS_REST_URL;
    const token = process.env.UPSTASH_REDIS_REST_TOKEN;
    if (!url || !token) {
      return undefined;
    }
    redis = new Redis({ url, token, retry: { retries: 1, backoff: () => 100 } });
  }
  return redis;
}

function getLimiter(client: Redis, name: string, { attempts, window }: Limit) {
  let limiter = limiters.get(name);
  if (!limiter) {
    limiter = new Ratelimit({
      redis: client,
      limiter: Ratelimit.slidingWindow(attempts, window),
      prefix: `devstash:rate-limit:${name}`,
      timeout: TIMEOUT_MS,
    });
    limiters.set(name, limiter);
  }
  return limiter;
}

// Fails open: a missing or unreachable Upstash must not lock everyone out.
async function checkLimit(name: string, limit: Limit, key: string): Promise<RateLimitResult> {
  try {
    const client = getRedis();
    if (!client) {
      if (!warnedMissingConfig) {
        warnedMissingConfig = true;
        console.warn("Rate limiting is off: the UPSTASH_REDIS_REST_* variables are not set");
      }
      return ALLOWED;
    }
    // Hashed so emails and IP addresses aren't stored in Redis.
    const result = await getLimiter(client, name, limit).limit(hashToken(key));
    if (result.reason === "timeout") {
      console.error(`Rate limit check timed out (${name}), allowing the request`);
      return ALLOWED;
    }
    return { success: result.success, remaining: result.remaining, reset: result.reset };
  } catch (error) {
    console.error(`Rate limit check failed (${name}), allowing the request`, error);
    return ALLOWED;
  }
}

/**
 * Counts an attempt against each limit of the action and denies it if either is reached.
 * The IP goes first: a blocked IP must not use up the limit of someone else's account.
 */
export async function checkRateLimit<A extends RateLimitAction>(
  action: A,
  keys: RateLimitKeys<A>,
): Promise<RateLimitResult> {
  const limits: Partial<Record<LimitKind, Limit>> = RATE_LIMITS[action];
  const values: Partial<Record<LimitKind, string>> = keys;

  let result = ALLOWED;
  for (const kind of ["ip", "account"] as const) {
    const limit = limits[kind];
    const key = values[kind];
    if (!limit || key === undefined) {
      continue;
    }
    const check = await checkLimit(`${action}:${kind}`, limit, key);
    if (!check.success) {
      return check;
    }
    if (check.remaining < result.remaining) {
      result = check;
    }
  }
  return result;
}

// Vercel overwrites `x-forwarded-for`, so clients can't forge it there. Behind another proxy,
// check that it does the same. Next.js sets it from the socket when there is no proxy.
export function getClientIp(headers: Headers) {
  return headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
}

export function getRetryAfterSeconds(reset: number) {
  return Math.max(1, Math.ceil((reset - Date.now()) / 1000));
}

export function getRateLimitMessage(retryAfterSeconds: number) {
  const minutes = Math.ceil(retryAfterSeconds / 60);
  return `Too many attempts. Please try again in ${minutes} ${minutes === 1 ? "minute" : "minutes"}.`;
}

// Auth.js only passes on an error's `code`, so the wait time travels inside it.
const SIGN_IN_CODE_PREFIX = "rate_limited_";

export function createRateLimitCode(reset: number) {
  return `${SIGN_IN_CODE_PREFIX}${getRetryAfterSeconds(reset)}`;
}

/** The seconds to wait, or null if the code is for another error. */
export function parseRateLimitCode(code: string | null) {
  if (!code?.startsWith(SIGN_IN_CODE_PREFIX)) {
    return null;
  }
  return Number(code.slice(SIGN_IN_CODE_PREFIX.length));
}
