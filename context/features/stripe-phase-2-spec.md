# Stripe Integration - Phase 2: Webhooks, Feature Gating & UI

## Overview

Let users subscribe to Pro and manage their subscription on `/settings`, keep `isPro` up to date with Stripe webhooks, and enforce the Free limits. Builds on Phase 1. Testing needs the Stripe CLI and test cards.

The code for every file is in `docs/stripe-integration-plan.md`.

## Prerequisites

- Phase 1 is merged
- Stripe sandbox is set up as described in the plan under "Stripe Dashboard setup": product and prices, customer portal (cancel at period end, switch plans), one subscription per customer, failed payments
- Stripe CLI 1.51.0 or later:

```bash
brew install stripe/stripe-cli/stripe
stripe login
stripe listen --all-snapshot --forward-to localhost:3000/api/webhooks/stripe
```

Copy the printed `whsec_…` value to `STRIPE_WEBHOOK_SECRET` in `.env` and restart the dev server.

## Requirements

### Webhook (`POST /api/webhooks/stripe`)

- Verify the signature with the raw request body; 400 if it is invalid
- Handle `checkout.session.completed` and `customer.subscription.created`, `.updated`, `.deleted`, `.paused` and `.resumed`, all through `syncSubscription`
- Return 500 if handling fails, so Stripe sends the event again
- Ignore other events with a 200

### Checkout and Portal

- `startCheckout` and `openBillingPortal` server actions return a Stripe URL that the browser opens
- The browser sends `monthly` or `yearly`, never a price ID
- Both Stripe pages return through `GET /api/billing/return`, which syncs the subscription and then redirects to `/settings`

### Billing Section (`/settings`)

- Between Editor and Password
- Free: the limits, and buttons for yearly ($72) and monthly ($8)
- Pro: billing period and renewal date, or "Pro until …" after a cancellation, and a "Manage billing" button
- A notice after a successful checkout, and a warning when a payment failed
- Still shows the plan if Stripe can't be reached
- Loading skeleton

### Feature Gating

- `createItem`: refuse item 51 on Free, and file and image items without Pro
- `createCollection`: refuse collection 4 on Free
- The error toast has an "Upgrade" button that opens `/settings`
- Uploads and content search are already gated
- Only creating is blocked: after a downgrade, existing items and collections can still be opened, edited and deleted

### Account Deletion

- Cancel the subscription before deleting the account; keep the account if that fails
- Delete the Stripe customer afterwards; only log a failure
- Say in the dialog that a subscription ends immediately, without a refund

### Homepage

- "Get Pro" links to `/settings`; signed-out visitors sign in first and come back

## Files to Create

1. `src/app/api/webhooks/stripe/route.ts`
2. `src/app/api/billing/return/route.ts`
3. `src/actions/billing.ts`
4. `src/hooks/useBillingRedirect.ts`
5. `src/components/settings/BillingSection.tsx`
6. `src/components/settings/UpgradeButtons.tsx`
7. `src/components/settings/ManageBillingButton.tsx`
8. `src/lib/stripe.test.ts` and `src/actions/billing.test.ts`

## Files to Modify

1. `src/lib/stripe.ts` - `verifyWebhookEvent`
2. `src/lib/billing.ts` - `handleStripeEvent`
3. `src/actions/items.ts`, `src/actions/collections.ts` - Usage limits
4. `src/actions/profile.ts`, `src/components/settings/DeleteAccountDialog.tsx` - Account deletion
5. `src/components/items/NewItemForm.tsx`, `src/components/collections/CollectionForm.tsx` - "Upgrade" in the toast
6. `src/app/(app)/settings/page.tsx` and `loading.tsx` - Billing section
7. `src/components/marketing/plans.ts`, `PlanCard.tsx`, `PricingPlans.tsx` - Shared prices, "Get Pro" link
8. `context/project-overview.md` (§4) and the unbuilt features in `.claude/agents/code-scanner.md` and `auth-auditor.md`

## Key Gotchas

- Account deletion must be in the same release as the checkout, or deleted users keep being charged
- Do the webhook's work before responding: Stripe only retries after an error
- With the Stripe CLI, the checkout returns without waiting for the webhook; that's why `/api/billing/return` syncs first
- `src/proxy.ts` needs no change: it doesn't match `/api`
- Unit tests only run for `src/actions` and `src/lib`, so keep the route files thin

## Environment Variables

```
STRIPE_WEBHOOK_SECRET=
ENFORCE_PLAN_LIMITS=true   # only while testing the limits locally
```

## Unit Tests

- `stripe.test.ts`: valid signature, wrong secret, changed body, old timestamp, missing secret (create signatures with `webhooks.generateTestHeaderString`)
- `billing.test.ts` in `src/lib`: handled events sync, other events don't, a failure is passed on
- `billing.test.ts` in `src/actions`: signed out, invalid period, no customer yet, Stripe failure, success
- `items.test.ts`, `collections.test.ts`: limit reached, file and image items on Free; mock `@/lib/db/usage-limits` for the existing tests
- `profile.test.ts`: canceled before the account is deleted, account kept if canceling fails, still signed out if only deleting the customer fails; mock `@/lib/billing` and `@/lib/db/billing`

## Testing

With `stripe listen` running, unless noted:

1. Subscribe monthly and yearly with `4242 4242 4242 4242`: Pro on return, right renewal date, 200 responses in the CLI
2. Stop `stripe listen` and subscribe: still Pro on return
3. Leave the checkout without paying: still Free
4. Click Upgrade in a second tab after subscribing: the portal opens
5. Switch from monthly to yearly in the portal
6. Cancel in the portal: "Pro until …" and still Pro; undo it: the renewal is back
7. Cancel immediately in the Stripe Dashboard: Free on the next page load
8. Send an unsigned request to the webhook: 400
9. Delete an account with a subscription: canceled, and the customer is deleted in Stripe
10. With `ENFORCE_PLAN_LIMITS=true`: item 51, collection 4 and an upload are refused on Free and work on Pro; "Upgrade" opens the settings
11. Downgrade with more than 50 items: they can still be opened, edited and deleted
12. Failed renewal with a test clock (see "Failed renewals" in the plan): Pro with a warning first, Free after the last retry
13. `/settings` in light and dark mode, and at 375px

## Before Deploying to Production

Production already has `ENFORCE_PLAN_LIMITS=true`, so the limits apply as soon as this phase is deployed. First:

- Repeat the Dashboard setup in live mode and create the live webhook
- Set the live `STRIPE_*` variables in Vercel, not in `.env.production`
- Correct the pricing text: AI, export and full content search are advertised but not built

## Out of Scope

- AI features, export and custom types
- Tax and refunds
- Pro badge in the type selector of the New Item dialog

## References

- Plan: `docs/stripe-integration-plan.md`
- Subscription webhooks: https://docs.stripe.com/billing/subscriptions/webhooks
- Return after checkout: https://docs.stripe.com/checkout/fulfillment
- Customer portal: https://docs.stripe.com/customer-management/configure-portal
- Local webhooks: https://docs.stripe.com/webhooks
