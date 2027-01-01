# Stripe Integration Plan

How to add the DevStash Pro subscription ($8 a month or $72 a year) with Stripe. Written on 2027-01-01 against the current codebase, `stripe` 23.4.0 and Next.js 16.5.1.

**This is a proposal; none of it is in the app yet.** The code was tried in a separate copy of the project: type check, unit tests and production build pass, and the webhook accepts signed requests and refuses forged ones. It has **not** been run against a real Stripe account or looked at in the browser.

## Summary

- **Stripe hosts all payment pages.** Checkout takes the payment; the customer portal handles cancellation, switching between monthly and yearly, cards and invoices.
- **No migration.** `User` already has `isPro`, `stripeCustomerId` and `stripeSubscriptionId`.
- **One function decides who has Pro.** `syncSubscription` asks Stripe for the customer's current subscription and saves the result. The webhook, the return from Stripe and the checkout all call it.
- **`isPro` goes into the session** at no extra cost, because the `jwt` callback already reads the user on every `auth()` call.
- **Billing goes on `/settings`**, next to the other account actions.
- **A downgrade only blocks creating.** Existing items and collections above the Free limits stay and can still be edited.

```mermaid
flowchart LR
    U[Settings: Upgrade] --> A[actions/billing.ts] --> C[Stripe Checkout]
    U2[Settings: Manage billing] --> A --> P[Customer portal]
    C --> R[/api/billing/return/]
    P --> R
    C -. event .-> W[/api/webhooks/stripe/]
    P -. event .-> W
    R --> S[syncSubscription]
    W --> S
    S -- reads --> ST[(Stripe)]
    S -- writes isPro --> DB[(Postgres)]
```

## Read this first

1. **The `jwt` callback in the research prompt would undo a security fix.** It leaves out the `sessionVersion` check, so old sessions would survive a password change or an account deletion. The version in [src/auth.ts](#srcauthts) below keeps the check.
2. **Deleting an account must cancel the subscription.** `deleteAccount` only knows the database and R2 today, so a deleted user would keep being charged.
3. **A page reload after checkout is not always enough.** Stripe waits up to 10 seconds for the webhook before it sends the user back, and with the Stripe CLI it doesn't wait at all. That's why users return through `/api/billing/return`, which updates the plan first.
4. **Production already has `ENFORCE_PLAN_LIMITS=true`** in `.env.production`, but its Stripe variables are empty. If the limits go live before the live keys, users reach a limit and can't upgrade.
5. **The pricing section sells features that don't exist yet**: AI, export, and search in the full content (only the first 200 characters are searched). Build them or change the text before charging money.

## Decisions

Decided on 2027-01-01, also in the overview (§4, §7 and §8):

- Billing lives on `/settings`, not on `/profile`.
- After a downgrade, everything stays and can be opened, edited and deleted. Only creating is blocked while the user is at or above the Free limits.

Still open, with the choice this plan uses:

| Question | Used in this plan | Alternative |
| --- | --- | --- |
| Does a failed renewal end Pro at once? | No, Pro stays while Stripe retries (`past_due`) | Remove `past_due` from `PRO_STATUSES` |
| Is there a refund when an account is deleted? | No, the subscription ends immediately | Refund by hand in Stripe |
| Where does "Get Pro" on the homepage go? | `/settings`; signed-out visitors sign in first and come back | Keep `/register`, which sends signed-in users to the dashboard |
| Is tax added? | No | Stripe Tax; check your obligations before launch |

## Current state

### User and session

| What | Where | State |
| --- | --- | --- |
| Plan fields | [schema.prisma](../prisma/schema.prisma) | `isPro` (default false), `stripeCustomerId` and `stripeSubscriptionId` (both unique). Nothing writes the Stripe fields. |
| Session | [auth.ts](../src/auth.ts) | JWT. Every `auth()` call reads `sessionVersion` and rejects the session if it changed. Only `user.id` is added to the session. |
| Proxy | [proxy.ts](../src/proxy.ts) | Separate Auth.js instance without database access. Protects `/settings`, and doesn't match `/api`, so it won't block the webhook. |
| User in pages | [db/user.ts](../src/lib/db/user.ts) | `getCurrentUserId()`, which redirects when signed out |
| User in actions | [actions/](../src/actions) | `auth()` directly, which returns an error instead of redirecting |
| User in the browser | - | No `useSession` or `SessionProvider` anywhere, so there is no client session to refresh |

### Payment code

There is none, except for the environment variables. Your local `.env` has a test key and both price IDs; `STRIPE_WEBHOOK_SECRET` is empty. `STRIPE_PUBLISHABLE_KEY`, just added to `.env.example`, isn't needed: only Stripe's own pages handle card data.

### Feature gating

| Feature | Limit | Checked now? | Where to check |
| --- | --- | --- | --- |
| Items | 50 | No | `createItem` in [actions/items.ts](../src/actions/items.ts) |
| Collections | 3 | No | `createCollection` in [actions/collections.ts](../src/actions/collections.ts) |
| Uploading files and images | Pro | Yes | [api/upload/route.ts](../src/app/api/upload/route.ts) |
| Creating file and image items | Pro | Only through the upload | `createItem`, added below |
| Searching content | Pro | Yes | [db/search.ts](../src/lib/db/search.ts) |
| AI, export, custom types | Pro | Not built | `canUsePro(session.user)` at the start of each new route or action |

`canUsePro` in [plan.ts](../src/lib/plan.ts) lets everyone through unless `ENFORCE_PLAN_LIMITS` is exactly `true`. Use it for every gate. Use `isPro` itself only to show the user's plan.

### Patterns the new code follows

- **Actions** return `{ success: true, data }` or `{ success: false, error }`, log the real error and show a general message.
- **API routes** use status codes, and `auth()` instead of `getCurrentUserId()`.
- **Service clients** (`r2.ts`, `email.ts`) are created on first use and throw if a variable is missing, so builds work without keys.
- **Queries** live in `src/lib/db` and are scoped to the user. The one exception below finds the user by Stripe customer, because a webhook has no session.
- **Tests** only run for `src/actions` and `src/lib`, so the route files stay thin.

## Files to create

First: `npm install stripe`

### `src/lib/validations/billing.ts`

```ts
import * as z from "zod";

export const billingPeriodSchema = z.enum(["monthly", "yearly"]);

export type BillingPeriod = z.infer<typeof billingPeriodSchema>;
```

The browser sends a period, never a price ID, so nobody can choose another price.

### `src/types/billing.ts`

```ts
import type { BillingPeriod } from "@/lib/validations/billing";

export interface SubscriptionSummary {
  period: BillingPeriod;
  // The next payment, or the end of access if `isEnding`.
  periodEnd: string;
  isEnding: boolean;
  paymentFailed: boolean;
}
```

### `src/lib/stripe.ts`

```ts
import "server-only";

import Stripe from "stripe";

import type { BillingPeriod } from "@/lib/validations/billing";

let stripe: Stripe | undefined;

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`${name} is not set`);
  }
  return value;
}

// No `apiVersion`: each SDK version is tied to the API version its types describe.
export function getStripe(): Stripe {
  stripe ??= new Stripe(requireEnv("STRIPE_SECRET_KEY"));
  return stripe;
}

export function getPriceId(period: BillingPeriod): string {
  return requireEnv(period === "yearly" ? "STRIPE_PRICE_YEARLY" : "STRIPE_PRICE_MONTHLY");
}

// Throws a StripeSignatureVerificationError if the request isn't from Stripe.
export function verifyWebhookEvent(body: string, signature: string): Stripe.Event {
  return getStripe().webhooks.constructEvent(body, signature, requireEnv("STRIPE_WEBHOOK_SECRET"));
}
```

### `src/lib/db/billing.ts`

```ts
import "server-only";

import { prisma } from "@/lib/db";

export interface BillingAccount {
  name: string | null;
  email: string | null;
  isPro: boolean;
  stripeCustomerId: string | null;
  stripeSubscriptionId: string | null;
}

export async function getBillingAccount(userId: string): Promise<BillingAccount> {
  return prisma.user.findUniqueOrThrow({
    where: { id: userId },
    select: {
      name: true,
      email: true,
      isPro: true,
      stripeCustomerId: true,
      stripeSubscriptionId: true,
    },
  });
}

export async function saveStripeCustomerId(userId: string, customerId: string): Promise<void> {
  await prisma.user.update({ where: { id: userId }, data: { stripeCustomerId: customerId } });
}

// Null removes Pro. False if no user has this customer, for example after the account was deleted.
export async function saveSubscription(
  customerId: string,
  subscriptionId: string | null,
): Promise<boolean> {
  const { count } = await prisma.user.updateMany({
    where: { stripeCustomerId: customerId },
    data: { isPro: subscriptionId !== null, stripeSubscriptionId: subscriptionId },
  });
  return count > 0;
}
```

### `src/lib/billing.ts`

```ts
import "server-only";

import type Stripe from "stripe";

import { getAppUrl } from "@/lib/auth-tokens";
import { getBillingAccount, saveStripeCustomerId, saveSubscription } from "@/lib/db/billing";
import { getPriceId, getStripe } from "@/lib/stripe";
import type { BillingPeriod } from "@/lib/validations/billing";
import type { SubscriptionSummary } from "@/types/billing";

// `past_due` keeps Pro while Stripe retries a failed renewal.
const PRO_STATUSES: readonly Stripe.Subscription.Status[] = ["active", "trialing", "past_due"];

// Reads the current state from Stripe instead of trusting an event, which can arrive late, twice
// or out of order. Safe to call at any time. Returns whether the customer has Pro.
export async function syncSubscription(customerId: string): Promise<boolean> {
  // Leaves out canceled subscriptions.
  const { data } = await getStripe().subscriptions.list({ customer: customerId });
  const subscription = data.find(({ status }) => PRO_STATUSES.includes(status));

  const saved = await saveSubscription(customerId, subscription?.id ?? null);
  if (!saved) {
    console.warn(`No user has the Stripe customer ${customerId}`);
  }
  return subscription !== undefined;
}

async function getOrCreateCustomerId(userId: string): Promise<string> {
  const { name, email, stripeCustomerId } = await getBillingAccount(userId);
  if (stripeCustomerId) {
    return stripeCustomerId;
  }
  const customer = await getStripe().customers.create(
    { name: name ?? undefined, email: email ?? undefined, metadata: { userId } },
    // Two clicks at the same moment get the same customer.
    { idempotencyKey: `create-customer-${userId}` },
  );
  // Saved before the checkout, so every webhook event finds its user.
  await saveStripeCustomerId(userId, customer.id);
  return customer.id;
}

export async function createPortalUrl(customerId: string): Promise<string> {
  const session = await getStripe().billingPortal.sessions.create({
    customer: customerId,
    return_url: `${getAppUrl()}/api/billing/return`,
  });
  return session.url;
}

export async function createCheckoutUrl(userId: string, period: BillingPeriod): Promise<string> {
  const customerId = await getOrCreateCustomerId(userId);
  // Someone who already subscribed, for example in another tab, must not pay twice.
  if (await syncSubscription(customerId)) {
    return createPortalUrl(customerId);
  }

  const session = await getStripe().checkout.sessions.create({
    mode: "subscription",
    customer: customerId,
    line_items: [{ price: getPriceId(period), quantity: 1 }],
    success_url: `${getAppUrl()}/api/billing/return?checkout=success`,
    cancel_url: `${getAppUrl()}/settings`,
  });
  if (!session.url) {
    throw new Error("Stripe returned a checkout session without a URL");
  }
  return session.url;
}

export async function getSubscriptionSummary(subscriptionId: string): Promise<SubscriptionSummary> {
  const subscription = await getStripe().subscriptions.retrieve(subscriptionId);
  const [item] = subscription.items.data;
  // Set by both ways Stripe schedules a cancellation, unlike `cancel_at_period_end`.
  const endsAt = subscription.cancel_at;
  return {
    period: item.price.recurring?.interval === "year" ? "yearly" : "monthly",
    periodEnd: new Date((endsAt ?? item.current_period_end) * 1000).toISOString(),
    isEnding: endsAt !== null,
    paymentFailed: subscription.status === "past_due",
  };
}

// Ends them immediately, without a refund.
export async function cancelSubscriptions(customerId: string): Promise<void> {
  const { data } = await getStripe().subscriptions.list({ customer: customerId });
  for (const { id, status } of data) {
    // Already ended, so Stripe would refuse to cancel it.
    if (status !== "incomplete_expired") {
      await getStripe().subscriptions.cancel(id);
    }
  }
}

export async function deleteStripeCustomer(customerId: string): Promise<void> {
  await getStripe().customers.del(customerId);
}

export async function handleStripeEvent(event: Stripe.Event): Promise<void> {
  switch (event.type) {
    case "checkout.session.completed":
    case "customer.subscription.created":
    case "customer.subscription.updated":
    case "customer.subscription.deleted":
    case "customer.subscription.paused":
    case "customer.subscription.resumed": {
      const { customer } = event.data.object;
      const customerId = typeof customer === "string" ? customer : customer?.id;
      if (customerId) {
        await syncSubscription(customerId);
      }
    }
  }
}
```

Stripe can deliver events twice or in the wrong order. Reading the current state makes both harmless, so no table of processed events is needed.

### `src/lib/db/usage-limits.ts`

```ts
import "server-only";

import { prisma } from "@/lib/db";
import { canUsePro, FREE_LIMITS } from "@/lib/plan";

// Two requests at the same moment can both pass, so a user can end up slightly over the limit.
export async function canAddItem(userId: string, user: { isPro: boolean }): Promise<boolean> {
  return canUsePro(user) || (await prisma.item.count({ where: { userId } })) < FREE_LIMITS.items;
}

export async function canAddCollection(userId: string, user: { isPro: boolean }): Promise<boolean> {
  return (
    canUsePro(user) ||
    (await prisma.collection.count({ where: { userId } })) < FREE_LIMITS.collections
  );
}
```

### `src/app/api/webhooks/stripe/route.ts`

```ts
import { NextResponse } from "next/server";
import Stripe from "stripe";

import { handleStripeEvent } from "@/lib/billing";
import { verifyWebhookEvent } from "@/lib/stripe";

// Called by Stripe, so there is no session: the signature proves who sent the request.
export async function POST(request: Request) {
  const signature = request.headers.get("stripe-signature") ?? "";
  // The signature covers the exact text, so it must not be parsed first.
  const body = await request.text();

  try {
    await handleStripeEvent(verifyWebhookEvent(body, signature));
    return NextResponse.json({ received: true });
  } catch (error) {
    if (error instanceof Stripe.errors.StripeSignatureVerificationError) {
      return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
    }
    // Not a 2xx, so Stripe sends the event again later.
    console.error("Handling the Stripe event failed", error);
    return NextResponse.json({ error: "Handling the event failed" }, { status: 500 });
  }
}
```

The work happens before the response on purpose. Answering first would lose the update if it then failed, because Stripe only retries after an error.

### `src/app/api/billing/return/route.ts`

```ts
import { type NextRequest, NextResponse } from "next/server";

import { auth } from "@/auth";
import { getAppUrl } from "@/lib/auth-tokens";
import { syncSubscription } from "@/lib/billing";
import { getBillingAccount } from "@/lib/db/billing";

// Stripe sends the user here after the checkout and the customer portal. Updates the plan before
// the settings page loads, because the webhook may not have arrived yet.
export async function GET(request: NextRequest) {
  const checkout = request.nextUrl.searchParams.get("checkout") === "success";
  const settingsUrl = new URL(checkout ? "/settings?checkout=success" : "/settings", getAppUrl());

  try {
    const session = await auth();
    if (session?.user?.id) {
      const { stripeCustomerId } = await getBillingAccount(session.user.id);
      if (stripeCustomerId) {
        await syncSubscription(stripeCustomerId);
      }
    }
  } catch (error) {
    // The webhook will still update the plan.
    console.error("Updating the plan after returning from Stripe failed", error);
  }
  return NextResponse.redirect(settingsUrl);
}
```

A route instead of code in the settings page, because the layout and the page load at the same time and the layout would still see the old plan.

### `src/actions/billing.ts`

```ts
"use server";

import { auth } from "@/auth";
import { createCheckoutUrl, createPortalUrl } from "@/lib/billing";
import { getBillingAccount } from "@/lib/db/billing";
import { billingPeriodSchema, type BillingPeriod } from "@/lib/validations/billing";

// `url` is a page on Stripe that the browser should open.
export type BillingUrlResult =
  | { success: true; data: { url: string } }
  | { success: false; error: string };

export async function startCheckout(period: BillingPeriod): Promise<BillingUrlResult> {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    return { success: false, error: "You're signed out. Sign in again to upgrade." };
  }

  const parsed = billingPeriodSchema.safeParse(period);
  if (!parsed.success) {
    return { success: false, error: "Choose monthly or yearly billing." };
  }

  try {
    return { success: true, data: { url: await createCheckoutUrl(userId, parsed.data) } };
  } catch (error) {
    console.error("Starting the checkout failed", error);
    return { success: false, error: "Could not open the checkout. Please try again." };
  }
}

export async function openBillingPortal(): Promise<BillingUrlResult> {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    return { success: false, error: "You're signed out. Sign in again to manage billing." };
  }

  try {
    const { stripeCustomerId } = await getBillingAccount(userId);
    if (!stripeCustomerId) {
      return { success: false, error: "This account has no billing details yet." };
    }
    return { success: true, data: { url: await createPortalUrl(stripeCustomerId) } };
  } catch (error) {
    console.error("Opening the billing portal failed", error);
    return { success: false, error: "Could not open the billing page. Please try again." };
  }
}
```

### `src/hooks/useBillingRedirect.ts`

```ts
"use client";

import { useTransition } from "react";
import { toast } from "sonner";

import type { BillingUrlResult } from "@/actions/billing";

// Opens the Stripe page an action returns.
export function useBillingRedirect() {
  const [pending, startTransition] = useTransition();

  function open(getUrl: () => Promise<BillingUrlResult>) {
    startTransition(async () => {
      try {
        const result = await getUrl();
        if (result.success) {
          window.location.assign(result.data.url);
        } else {
          toast.error(result.error);
        }
      } catch {
        toast.error("Could not reach the server. Check your connection and try again.");
      }
    });
  }

  return { pending, open };
}
```

### `src/components/settings/BillingSection.tsx`

```tsx
import { FormAlert } from "@/components/auth/FormAlert";
import { ManageBillingButton } from "@/components/settings/ManageBillingButton";
import { UpgradeButtons } from "@/components/settings/UpgradeButtons";
import { Card } from "@/components/ui/card";
import { getSubscriptionSummary } from "@/lib/billing";
import { getBillingAccount } from "@/lib/db/billing";
import { FREE_LIMITS } from "@/lib/plan";
import type { SubscriptionSummary } from "@/types/billing";

const DATE_FORMAT = new Intl.DateTimeFormat("en-US", { dateStyle: "long", timeZone: "UTC" });

// Null if Stripe can't be reached: the plan itself comes from the database.
async function loadSummary(subscriptionId: string): Promise<SubscriptionSummary | null> {
  try {
    return await getSubscriptionSummary(subscriptionId);
  } catch (error) {
    console.error("Loading the subscription failed", error);
    return null;
  }
}

function describeSubscription({ period, periodEnd, isEnding }: SubscriptionSummary) {
  const date = DATE_FORMAT.format(new Date(periodEnd));
  return isEnding ? `Pro until ${date}, then Free.` : `Billed ${period}. Renews on ${date}.`;
}

interface BillingSectionProps {
  userId: string;
  // The user just came back from the checkout.
  checkoutDone: boolean;
}

export async function BillingSection({ userId, checkoutDone }: BillingSectionProps) {
  const { isPro, stripeCustomerId, stripeSubscriptionId } = await getBillingAccount(userId);
  const summary = isPro && stripeSubscriptionId ? await loadSummary(stripeSubscriptionId) : null;

  return (
    <div className="flex flex-col gap-3">
      {checkoutDone && (
        <FormAlert
          variant="info"
          message={
            isPro
              ? "Welcome to Pro! Everything is unlocked."
              : "Your payment is being processed. Reload this page in a moment."
          }
        />
      )}
      {summary?.paymentFailed && (
        <FormAlert message="Your last payment failed. Update your card to keep Pro." />
      )}
      <Card className="flex-row flex-wrap items-center justify-between gap-4 px-5">
        <div className="flex flex-col gap-1">
          <p className="font-medium">{isPro ? "Pro" : "Free"}</p>
          <p className="text-sm text-muted-foreground">
            {isPro
              ? summary && describeSubscription(summary)
              : `Up to ${FREE_LIMITS.items} items and ${FREE_LIMITS.collections} collections.`}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {!isPro && <UpgradeButtons />}
          {stripeCustomerId && <ManageBillingButton />}
        </div>
      </Card>
    </div>
  );
}
```

### `src/components/settings/UpgradeButtons.tsx`

```tsx
"use client";

import { startCheckout } from "@/actions/billing";
import { PRO_PRICES } from "@/components/marketing/plans";
import { Button } from "@/components/ui/button";
import { useBillingRedirect } from "@/hooks/useBillingRedirect";

export function UpgradeButtons() {
  const { pending, open } = useBillingRedirect();

  return (
    <div className="flex flex-wrap gap-2">
      <Button disabled={pending} onClick={() => open(() => startCheckout("yearly"))}>
        Yearly, {PRO_PRICES.yearly.amount}
      </Button>
      <Button
        variant="outline"
        disabled={pending}
        onClick={() => open(() => startCheckout("monthly"))}
      >
        Monthly, {PRO_PRICES.monthly.amount}
      </Button>
    </div>
  );
}
```

### `src/components/settings/ManageBillingButton.tsx`

```tsx
"use client";

import { openBillingPortal } from "@/actions/billing";
import { Button } from "@/components/ui/button";
import { useBillingRedirect } from "@/hooks/useBillingRedirect";

export function ManageBillingButton() {
  const { pending, open } = useBillingRedirect();

  return (
    <Button variant="outline" disabled={pending} onClick={() => open(openBillingPortal)}>
      {pending ? "Opening…" : "Manage billing"}
    </Button>
  );
}
```

## Files to modify

### `src/auth.ts`

```diff
@@
       const current = await prisma.user.findUnique({
         where: { id: token.sub },
-        select: { sessionVersion: true },
+        select: { sessionVersion: true, isPro: true },
       });
       if (!current) {
@@
       }
       // `user` is only set at sign-in.
-      if (user) {
-        return { ...token, sessionVersion: current.sessionVersion };
+      if (!user && token.sessionVersion !== current.sessionVersion) {
+        return null;
       }
-      return token.sessionVersion === current.sessionVersion ? token : null;
+      // Read on every call, so a change by the Stripe webhook shows on the next request.
+      return { ...token, sessionVersion: current.sessionVersion, isPro: current.isPro };
     },
     session({ session, token }) {
@@
         session.user.id = token.sub;
       }
+      session.user.isPro = token.isPro === true;
       return session;
     },
```

This adds a column to a query that already runs, not a new query.

### `src/types/next-auth.d.ts`

```diff
@@
     user: {
       id: string;
+      isPro: boolean;
     } & DefaultSession["user"];
   }
```

### `src/lib/plan.ts`

```diff
@@
 export const ENFORCE_PLAN_LIMITS = process.env.ENFORCE_PLAN_LIMITS === "true";
 
+export const FREE_LIMITS = { items: 50, collections: 3 } as const;
+
 export function canUsePro(user: { isPro: boolean }): boolean {
   return !ENFORCE_PLAN_LIMITS || user.isPro;
```

### `src/actions/items.ts`

```diff
@@
   type ItemFileData,
 } from "@/lib/db/items";
+import { canAddItem } from "@/lib/db/usage-limits";
 import { isUserFileKey } from "@/lib/file-keys";
 import { getFileError, isFileItemTypeName } from "@/lib/file-types";
 import { getItemTypeFields, SYSTEM_ITEM_TYPES } from "@/lib/item-types";
+import { canUsePro, FREE_LIMITS } from "@/lib/plan";
 import { deleteStoredFile, getStoredFileInfo } from "@/lib/r2";
 import {
@@
 export type CreateItemResult =
   | { success: true; data: ItemDetail }
-  | { success: false; error: string; fieldErrors?: CreateItemFieldErrors };
+  | {
+      success: false;
+      error: string;
+      fieldErrors?: CreateItemFieldErrors;
+      upgradeRequired?: true;
+    };
 
 export type UpdateItemResult =
@@
 }
 
+// Null if the user's plan allows the new item.
+async function getPlanError(
+  user: { id: string; isPro: boolean },
+  isProType: boolean,
+): Promise<string | null> {
+  if (isProType && !canUsePro(user)) {
+    return "Files and images need the Pro plan.";
+  }
+  return (await canAddItem(user.id, user))
+    ? null
+    : `The Free plan includes ${FREE_LIMITS.items} items. Upgrade to Pro to add more.`;
+}
+
 export async function createItem(input: CreateItemInput): Promise<CreateItemResult> {
   const session = await auth();
@@
   try {
     // The schema only accepts the names in this list.
-    const { contentType } = SYSTEM_ITEM_TYPES.find(({ name }) => name === type)!;
+    const { contentType, pro } = SYSTEM_ITEM_TYPES.find(({ name }) => name === type)!;
+    const planError = await getPlanError(session.user, pro);
+    if (planError) {
+      return { success: false, error: planError, upgradeRequired: true };
+    }
+
     const kind = { contentType, typeName: type };
     const errors = getMissingFieldErrors(kind, data) ?? (await getCollectionErrors(userId, data));
```

### `src/actions/collections.ts`

```diff
@@
   updateCollection as updateCollectionInDb,
 } from "@/lib/db/collections";
+import { canAddCollection } from "@/lib/db/usage-limits";
+import { FREE_LIMITS } from "@/lib/plan";
 import {
   collectionIdSchema,
@@
 export type SaveCollectionResult =
   | { success: true; data: CollectionSummary }
-  | { success: false; error: string; fieldErrors?: CollectionFieldErrors };
+  | {
+      success: false;
+      error: string;
+      fieldErrors?: CollectionFieldErrors;
+      upgradeRequired?: true;
+    };
 
 export type DeleteCollectionResult =
@@
 
   try {
+    if (!(await canAddCollection(userId, session.user))) {
+      return {
+        success: false,
+        error: `The Free plan includes ${FREE_LIMITS.collections} collections. Upgrade to Pro to add more.`,
+        upgradeRequired: true,
+      };
+    }
     return { success: true, data: await createCollectionInDb(userId, parsed.data) };
   } catch (error) {
```

### `src/actions/profile.ts`

```diff
@@
 
 import { signOut } from "@/auth";
+import { cancelSubscriptions, deleteStripeCustomer } from "@/lib/billing";
 import { PASSWORD_RESET_PREFIX } from "@/lib/auth-tokens";
 import { prisma } from "@/lib/db";
+import { getBillingAccount } from "@/lib/db/billing";
 import { getCurrentUserId } from "@/lib/db/user";
 import { deleteAllUserFiles } from "@/lib/r2";
@@
 export async function deleteAccount(): Promise<DeleteAccountResult | undefined> {
   const userId = await getCurrentUserId();
+  let stripeCustomerId: string | null;
   try {
-    const user = await prisma.user.findUnique({ where: { id: userId }, select: { email: true } });
-    const identifiers = user?.email ? [user.email, `${PASSWORD_RESET_PREFIX}${user.email}`] : [];
+    const account = await getBillingAccount(userId);
+    stripeCustomerId = account.stripeCustomerId;
+    // First, and the account stays if it fails: nobody may keep paying for a deleted account.
+    if (stripeCustomerId) {
+      await cancelSubscriptions(stripeCustomerId);
+    }
 
+    const { email } = account;
+    const identifiers = email ? [email, `${PASSWORD_RESET_PREFIX}${email}`] : [];
+
     await prisma.$transaction(
       [
@@
   }
 
+  // Removes the name and email Stripe still has. Nothing is billed anymore if this fails.
+  if (stripeCustomerId) {
+    try {
+      await deleteStripeCustomer(stripeCustomerId);
+    } catch (error) {
+      console.error(`Deleting the Stripe customer ${stripeCustomerId} failed`, error);
+    }
+  }
+
   // Throws a Next.js redirect, so it must stay outside the try/catch.
   await signOut({ redirectTo: "/sign-in?deleted=1" });
```

Also mention the subscription in the text of [DeleteAccountDialog.tsx](../src/components/settings/DeleteAccountDialog.tsx): it ends immediately, without a refund.

### `src/components/items/NewItemForm.tsx`

```diff
@@
         } else {
           setErrors(result.fieldErrors ?? {});
-          toast.error(result.error);
+          toast.error(result.error, {
+            action: result.upgradeRequired && {
+              label: "Upgrade",
+              onClick: () => router.push("/settings"),
+            },
+          });
         }
       } catch {
```

Make the same change in `src/components/collections/CollectionForm.tsx`.

### `src/app/(app)/settings/page.tsx`

```diff
@@
 import { Suspense } from "react";
 
+import { BillingSection } from "@/components/settings/BillingSection";
 import { ChangePasswordDialog } from "@/components/settings/ChangePasswordDialog";
 import { DeleteAccountDialog } from "@/components/settings/DeleteAccountDialog";
@@
 export const metadata: Metadata = { title: "Settings · DevStash" };
 
-export default async function SettingsPage() {
-  const userId = await getCurrentUserId();
+export default async function SettingsPage({ searchParams }: PageProps<"/settings">) {
+  const [userId, query] = await Promise.all([getCurrentUserId(), searchParams]);
   const user = await getProfileUser(userId);
   // The session can outlive a deleted account.
@@
       </PageSection>
 
+      <PageSection title="Billing" description="Your plan and payment details.">
+        <Suspense fallback={<Skeleton className="h-20 rounded-xl" />}>
+          <BillingSection userId={userId} checkoutDone={query.checkout === "success"} />
+        </Suspense>
+      </PageSection>
+
       {user.hasPassword && (
         <PageSection title="Password" description="Change the password you sign in with.">
```

### `src/app/(app)/settings/loading.tsx`

```diff
@@
 
       <section className="flex flex-col gap-4">
+        <Skeleton className="h-6 w-20" />
+        <Skeleton className="h-20 rounded-xl" />
+      </section>
+
+      <section className="flex flex-col gap-4">
         <Skeleton className="h-6 w-24" />
         <Skeleton className="h-8 w-40 rounded-lg" />
```

### `src/components/marketing/plans.ts`

```diff
@@
 import { GET_STARTED } from "@/components/marketing/links";
+import type { BillingPeriod } from "@/lib/validations/billing";
 
-export type BillingPeriod = "monthly" | "yearly";
 
 interface PlanPrice {
@@
 const FREE_PRICE: PlanPrice = { amount: "$0", note: "For trying it out and small stashes" };
 
+export const PRO_PRICES: Record<BillingPeriod, PlanPrice> = {
+  monthly: { amount: "$8", per: "month", note: "Billed every month" },
+  yearly: { amount: "$72", per: "year", note: "$6 a month, billed once a year" },
+};
+
 export const PLANS: Plan[] = [
   {
@@
   {
     name: "Pro",
-    prices: {
-      monthly: { amount: "$8", per: "month", note: "Billed every month" },
-      yearly: { amount: "$72", per: "year", note: "$6 a month, billed once a year" },
-    },
+    prices: PRO_PRICES,
     callToAction: "Get Pro",
-    // Until Stripe billing exists.
-    href: "/register",
+    // Signed-out visitors go through sign-in first and then come back.
+    href: "/settings",
     features: [
       "Unlimited items",
```

`PlanCard.tsx` and `PricingPlans.tsx` then import `BillingPeriod` from `@/lib/validations/billing`.

### Existing tests

- `items.test.ts` and `collections.test.ts`: mock `@/lib/db/usage-limits` and let it return `true` in `beforeEach`.
- `profile.test.ts`: mock `@/lib/billing` and `@/lib/db/billing`; `deleteAccount` now gets the email from `getBillingAccount`.

### Documentation

`context/project-overview.md`: add the new files (§4). Billing on `/settings` and the behavior after a downgrade are already in it. Remove `STRIPE_PUBLISHABLE_KEY` from `.env.example`.

## Stripe Dashboard setup

Do this in a sandbox first, then again in live mode. Products, portal settings, webhooks and keys are separate.

1. **Product**: "DevStash Pro" with two recurring prices, $8 per month and $72 per year. Your `.env` already has two price IDs; check that they have these amounts and aren't swapped.
2. **Customer portal** (Settings → Billing → Customer portal):
   - Cancel subscriptions: on, at the end of the billing period
   - Switch plans: on, with both prices. It is off by default.
   - Update payment methods and show invoices: on
   - Login link: on, needed for step 3
3. **One subscription per customer** (Settings → Checkout and Payment Links): send existing subscribers to the customer portal. This covers two checkouts open at the same time, which the app's own check can miss.
4. **Failed payments** (Settings → Billing): turn on retries and emails to the customer, and cancel the subscription when all retries fail.
5. **Webhook** (live mode only; use the CLI locally): `https://<your domain>/api/webhooks/stripe` with these events:
   - `checkout.session.completed`
   - `customer.subscription.created`, `.updated`, `.deleted`, `.paused`, `.resumed`

### Environment variables

| Variable | Local | Production (Vercel) |
| --- | --- | --- |
| `STRIPE_SECRET_KEY` | Test key (set) | Live key |
| `STRIPE_WEBHOOK_SECRET` | Printed by `stripe listen` | From the live webhook |
| `STRIPE_PRICE_MONTHLY`, `STRIPE_PRICE_YEARLY` | Test prices (set) | Live prices |
| `APP_URL` | Set | Set; users return from Stripe to this address |
| `ENFORCE_PLAN_LIMITS` | `false`; `true` to test limits | `true` (set) |

Set the live values in Vercel rather than in `.env.production`: `next start` loads that file on your computer too.

### Receiving events locally

The Stripe CLI isn't installed yet. Version 1.51.0 or later is needed for this command:

```bash
brew install stripe/stripe-cli/stripe
stripe login
stripe listen --all-snapshot --forward-to localhost:3000/api/webhooks/stripe
```

Copy the printed `whsec_…` value to `STRIPE_WEBHOOK_SECRET` and restart the dev server.

## Testing checklist

### Unit tests

- [ ] `lib/billing.test.ts`: `active`, `trialing` and `past_due` give Pro, every other status and no subscription remove it; the active one is found among several; a customer without a user is ignored; the customer is saved before the checkout; an existing subscriber gets the portal; a scheduled cancellation is shown; a failure is passed on
- [ ] `lib/stripe.test.ts`: valid signature, wrong secret, changed body, old timestamp, missing secret. The SDK creates test signatures with `webhooks.generateTestHeaderString`.
- [ ] `lib/db/usage-limits.test.ts`: 49 and 50 items, 2 and 3 collections, Pro, scoped by `userId`
- [ ] `actions/billing.test.ts`: signed out, invalid period, no customer yet, Stripe failure, success
- [ ] `actions/items.test.ts`, `actions/collections.test.ts`: limit reached, and file and image items on Free
- [ ] `actions/profile.test.ts`: subscription canceled before the account is deleted; account kept if that fails; still signed out if only deleting the customer fails

### In the browser, with test cards

- [ ] Monthly and yearly checkout with `4242 4242 4242 4242`: Pro on return, with the right renewal date
- [ ] The same with `stripe listen` stopped: still Pro on return
- [ ] Going back from the checkout without paying: still Free, buttons work
- [ ] Clicking Upgrade in a second tab after subscribing: opens the portal
- [ ] Switching from monthly to yearly in the portal
- [ ] Canceling in the portal: "Pro until …", still Pro; undoing it shows the renewal again
- [ ] Canceling immediately in the Dashboard: Free on the next page load
- [ ] Deleting the account: subscription canceled and customer deleted in Stripe
- [ ] Password change still signs out other browsers (the `jwt` callback changed)
- [ ] With `ENFORCE_PLAN_LIMITS=true`: item 51, collection 4 and an upload are refused on Free, and "Upgrade" opens the settings; all work on Pro
- [ ] After a downgrade above the limits: items can still be opened, edited and deleted
- [ ] Settings in light and dark mode and at 375px

### Failed renewals

Stripe only lets you move time forward for customers created inside a test clock. Create a test clock with a customer and subscription in the Dashboard, save that customer's ID as the `stripeCustomerId` of a test user, switch the card to `4000 0000 0000 0341` and advance the clock.

- [ ] First failure: still Pro, with the payment warning
- [ ] All retries failed: Free

## Implementation order

1. **Phase 1, core infrastructure** ([spec](../context/features/stripe-phase-1-spec.md)): Stripe client, billing logic, `isPro` in the session, `usage-limits.ts` and their tests. Nothing changes for users.
2. **Phase 2, integration and UI** ([spec](../context/features/stripe-phase-2-spec.md)): webhook, return route, actions, settings section, limits, homepage link **and the account deletion change**. Nobody should be able to subscribe before deletion cancels.
3. **Launch**: live Dashboard settings and Vercel variables **before** Phase 2 is deployed, corrected pricing text, then one real purchase with a refund.

## Known gaps

- `npm run db:seed` sets the demo user back to Free, but doesn't cancel its subscription. `npm run db:delete-users` doesn't touch Stripe either. Both only matter for test data.
- If a customer is deleted by hand in the Stripe Dashboard, their next checkout probably fails until `stripeCustomerId` is cleared. Cancel the subscription instead.
- Pro applies to any active subscription. Selling a second product would need a check of the price.
- Free users still see the file and image types in the New Item dialog, and only learn at upload that they need Pro. A "Pro" badge there would be a small follow-up.

## Sources

Checked on 2027-01-01.

- Stripe: [subscription statuses](https://docs.stripe.com/api/subscriptions/object), [subscription webhooks](https://docs.stripe.com/billing/subscriptions/webhooks), [return after checkout](https://docs.stripe.com/checkout/fulfillment), [customer portal](https://docs.stripe.com/customer-management/configure-portal), [one subscription per customer](https://docs.stripe.com/payments/checkout/limit-subscriptions), [scheduled cancellations](https://docs.stripe.com/billing/subscriptions/billing-mode/compare), [local webhooks](https://docs.stripe.com/webhooks), [stripe-node changelog](https://github.com/stripe/stripe-node/blob/master/CHANGELOG.md)
- Next.js: [Route Handlers](https://nextjs.org/docs/app/api-reference/file-conventions/route)
