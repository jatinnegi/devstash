# Stripe Integration - Phase 1: Core Infrastructure

## Overview

Add the server-side foundation for DevStash Pro ($8/mo or $72/yr): the Stripe client, the billing logic, `isPro` in the session, and the usage limits module with unit tests. Nothing changes for users yet, and the Stripe CLI isn't needed. Webhooks, feature gating and UI follow in Phase 2.

The code for every file is in `docs/stripe-integration-plan.md`.

## Requirements

- Install `stripe` (the plan was checked with 23.4.0)
- Create the Stripe client on first use, so the build works without keys
- Add `isPro` to the session, read from the database on every `auth()` call
- Add `FREE_LIMITS` (50 items, 3 collections) to `src/lib/plan.ts`
- Create the usage limits module; it isn't used by any action yet
- Create the billing logic: customer, checkout URL, portal URL, subscription sync, subscription summary, cancellation
- No database migration: `User` already has `isPro`, `stripeCustomerId` and `stripeSubscriptionId`

## Files to Create

1. `src/lib/validations/billing.ts` - Zod schema for `monthly` / `yearly`
2. `src/types/billing.ts` - `SubscriptionSummary`
3. `src/lib/stripe.ts` - `getStripe`, `getPriceId` (`verifyWebhookEvent` comes in Phase 2)
4. `src/lib/db/billing.ts` - Billing fields of the user: read, save customer, save subscription
5. `src/lib/billing.ts` - Billing logic (`handleStripeEvent` comes in Phase 2)
6. `src/lib/db/usage-limits.ts` - `canAddItem`, `canAddCollection`
7. `src/lib/db/usage-limits.test.ts`
8. `src/lib/billing.test.ts`

## Files to Modify

1. `src/auth.ts` - `isPro` in the `jwt` and `session` callbacks
2. `src/types/next-auth.d.ts` - `isPro` on `Session.user`
3. `src/lib/plan.ts` - `FREE_LIMITS`
4. `.env.example` - Remove `STRIPE_PUBLISHABLE_KEY`; Stripe hosts the payment pages, so it isn't needed
5. `context/project-overview.md` - New files in §4

## Key Gotchas

Use Context7 to verify the newest Stripe API and conventions.

- **Keep the `sessionVersion` check in the `jwt` callback.** The snippet in `context/research/stripe-integration-research.md` leaves it out, which would keep old sessions alive after a password change or account deletion. Use the version from the plan.
- `syncSubscription` reads the current state from Stripe and is the only code that changes `isPro`
- `active`, `trialing` and `past_due` count as Pro; `past_due` means Stripe is still retrying a failed payment
- Save the Stripe customer ID before creating a checkout, so later events find their user
- Show a scheduled cancellation from `cancel_at`, not `cancel_at_period_end`, which stays `false` for newer subscriptions
- Use `canUsePro` for gates and `isPro` only to show the user's plan

## Environment Variables

```
STRIPE_SECRET_KEY=
STRIPE_PRICE_MONTHLY=
STRIPE_PRICE_YEARLY=
```

Already set in the local `.env` with test values. Check in the Stripe Dashboard that the prices are $8 per month and $72 per year, and not swapped.

## Unit Tests

### `usage-limits.test.ts`

Mock `@/lib/db`. Cover both functions:

| Case | Items | Collections | Result |
| --- | --- | --- | --- |
| Free, below the limit | 49 | 2 | Allowed |
| Free, at the limit | 50 | 3 | Refused |
| Free, above the limit (after a downgrade) | 51 | 4 | Refused |
| Pro | - | - | Allowed without counting |
| `ENFORCE_PLAN_LIMITS` not `true` | - | - | Allowed without counting |

- Counts are scoped by `userId`
- A database error is passed on instead of allowing the item

`plan.ts` reads the flag when it loads: use `vi.stubEnv`, `vi.resetModules` and a dynamic import, as in `src/lib/plan.test.ts`.

### `billing.test.ts`

Mock `@/lib/stripe` and `@/lib/db/billing`:

- `syncSubscription`: each status, no subscription, the active one among several, a customer without a user
- `createCheckoutUrl`: a new customer is saved before the checkout, the right price is used, an existing subscriber gets the portal instead
- `getSubscriptionSummary`: renewal, scheduled cancellation, failed payment
- `cancelSubscriptions`: cancels every subscription that hasn't ended

## Testing

1. `npm test`, `npm run lint` and `npm run build` pass
2. Sign in with email/password and with GitHub
3. Change a password while signed in to two browsers: both are signed out
4. Set `isPro` to true for a test user in Prisma Studio: `/api/auth/session` shows the change after a reload without signing in again

## Out of Scope

- Webhook, checkout and portal actions, feature gating, UI (Phase 2)
- Letting anyone subscribe: account deletion doesn't cancel subscriptions until Phase 2

## References

- Plan: `docs/stripe-integration-plan.md`
- Subscription statuses: https://docs.stripe.com/api/subscriptions/object
- stripe-node changelog: https://github.com/stripe/stripe-node/blob/master/CHANGELOG.md
