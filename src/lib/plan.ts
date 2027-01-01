// Off during development, so every user gets everything.
export const ENFORCE_PLAN_LIMITS = process.env.ENFORCE_PLAN_LIMITS === "true";

export const FREE_LIMITS = { items: 50, collections: 3 } as const;

export function canUsePro(user: { isPro: boolean }): boolean {
  return !ENFORCE_PLAN_LIMITS || user.isPro;
}
