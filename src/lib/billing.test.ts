import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  cancelSubscriptions,
  createCheckoutUrl,
  createPortalUrl,
  deleteStripeCustomer,
  getSubscriptionSummary,
  handleStripeEvent,
  syncSubscription,
} from "@/lib/billing";
import { getBillingAccount, saveStripeCustomerId, saveSubscription } from "@/lib/db/billing";
import { getPriceId, getStripe } from "@/lib/stripe";

vi.mock("@/lib/stripe", () => ({ getStripe: vi.fn(), getPriceId: vi.fn() }));
vi.mock("@/lib/db/billing", () => ({
  getBillingAccount: vi.fn(),
  saveStripeCustomerId: vi.fn(),
  saveSubscription: vi.fn(),
}));

const USER_ID = "user1";
const CUSTOMER_ID = "cus_1";
const APP_URL = "https://devstash.test";
const CHECKOUT_URL = "https://checkout.stripe.test/session";
const PORTAL_URL = "https://billing.stripe.test/session";

const stripe = {
  customers: { create: vi.fn(), del: vi.fn() },
  subscriptions: { list: vi.fn(), retrieve: vi.fn(), cancel: vi.fn() },
  checkout: { sessions: { create: vi.fn() } },
  billingPortal: { sessions: { create: vi.fn() } },
};

function mockSubscriptions(...data: { id: string; status: string }[]) {
  stripe.subscriptions.list.mockResolvedValue({ data });
}

function mockAccount(stripeCustomerId: string | null) {
  vi.mocked(getBillingAccount).mockResolvedValue({
    name: "Ada",
    email: "ada@example.com",
    isPro: false,
    stripeCustomerId,
    stripeSubscriptionId: null,
  });
}

beforeEach(() => {
  vi.stubEnv("APP_URL", APP_URL);
  vi.mocked(getStripe).mockReturnValue(stripe as never);
  vi.mocked(getPriceId).mockImplementation((period) => `price_${period}`);
  vi.mocked(saveSubscription).mockResolvedValue(true);
  stripe.customers.create.mockResolvedValue({ id: CUSTOMER_ID });
  stripe.checkout.sessions.create.mockResolvedValue({ url: CHECKOUT_URL });
  stripe.billingPortal.sessions.create.mockResolvedValue({ url: PORTAL_URL });
  mockSubscriptions();
});

describe("syncSubscription", () => {
  it.each(["active", "trialing", "past_due"])("gives Pro for the status %s", async (status) => {
    mockSubscriptions({ id: "sub_1", status });

    expect(await syncSubscription(CUSTOMER_ID)).toBe(true);
    expect(saveSubscription).toHaveBeenCalledExactlyOnceWith(CUSTOMER_ID, "sub_1");
  });

  it.each(["incomplete", "incomplete_expired", "unpaid", "paused", "canceled"])(
    "removes Pro for the status %s",
    async (status) => {
      mockSubscriptions({ id: "sub_1", status });

      expect(await syncSubscription(CUSTOMER_ID)).toBe(false);
      expect(saveSubscription).toHaveBeenCalledExactlyOnceWith(CUSTOMER_ID, null);
    },
  );

  it("removes Pro without a subscription", async () => {
    expect(await syncSubscription(CUSTOMER_ID)).toBe(false);
    expect(saveSubscription).toHaveBeenCalledExactlyOnceWith(CUSTOMER_ID, null);
  });

  it("finds the active subscription among several", async () => {
    mockSubscriptions(
      { id: "sub_1", status: "incomplete_expired" },
      { id: "sub_2", status: "active" },
      { id: "sub_3", status: "unpaid" },
    );

    expect(await syncSubscription(CUSTOMER_ID)).toBe(true);
    expect(saveSubscription).toHaveBeenCalledExactlyOnceWith(CUSTOMER_ID, "sub_2");
  });

  it("only reads the customer's own subscriptions", async () => {
    await syncSubscription(CUSTOMER_ID);

    expect(stripe.subscriptions.list).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ customer: CUSTOMER_ID }),
    );
  });

  it("ignores a customer without a user", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.mocked(saveSubscription).mockResolvedValue(false);

    await expect(syncSubscription(CUSTOMER_ID)).resolves.toBe(false);
    expect(warn).toHaveBeenCalledOnce();
  });

  it("passes on a Stripe failure without changing the plan", async () => {
    stripe.subscriptions.list.mockRejectedValue(new Error("Stripe unreachable"));

    await expect(syncSubscription(CUSTOMER_ID)).rejects.toThrow("Stripe unreachable");
    expect(saveSubscription).not.toHaveBeenCalled();
  });
});

describe("createCheckoutUrl", () => {
  it("saves a new customer before creating the checkout", async () => {
    mockAccount(null);

    expect(await createCheckoutUrl(USER_ID, "monthly")).toBe(CHECKOUT_URL);
    expect(stripe.customers.create).toHaveBeenCalledExactlyOnceWith(
      { name: "Ada", email: "ada@example.com", metadata: { userId: USER_ID } },
      { idempotencyKey: expect.stringContaining(USER_ID) },
    );
    expect(saveStripeCustomerId).toHaveBeenCalledExactlyOnceWith(USER_ID, CUSTOMER_ID);
    expect(vi.mocked(saveStripeCustomerId).mock.invocationCallOrder[0]).toBeLessThan(
      stripe.checkout.sessions.create.mock.invocationCallOrder[0],
    );
  });

  it("creates no checkout if the new customer can't be saved", async () => {
    mockAccount(null);
    vi.mocked(saveStripeCustomerId).mockRejectedValue(new Error("Database unreachable"));

    await expect(createCheckoutUrl(USER_ID, "monthly")).rejects.toThrow("Database unreachable");
    expect(stripe.checkout.sessions.create).not.toHaveBeenCalled();
  });

  it("reuses the saved customer", async () => {
    mockAccount("cus_saved");

    await createCheckoutUrl(USER_ID, "monthly");

    expect(stripe.customers.create).not.toHaveBeenCalled();
    expect(saveStripeCustomerId).not.toHaveBeenCalled();
    expect(stripe.checkout.sessions.create).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ customer: "cus_saved" }),
    );
  });

  it.each(["monthly", "yearly"] as const)("uses the %s price", async (period) => {
    mockAccount(CUSTOMER_ID);

    await createCheckoutUrl(USER_ID, period);

    expect(stripe.checkout.sessions.create).toHaveBeenCalledExactlyOnceWith({
      mode: "subscription",
      customer: CUSTOMER_ID,
      line_items: [{ price: `price_${period}`, quantity: 1 }],
      success_url: `${APP_URL}/api/billing/return?checkout=success`,
      cancel_url: `${APP_URL}/settings`,
    });
  });

  it("sends an existing subscriber to the portal instead", async () => {
    mockAccount(CUSTOMER_ID);
    mockSubscriptions({ id: "sub_1", status: "active" });

    expect(await createCheckoutUrl(USER_ID, "yearly")).toBe(PORTAL_URL);
    expect(stripe.checkout.sessions.create).not.toHaveBeenCalled();
  });

  it("fails if Stripe returns no URL", async () => {
    mockAccount(CUSTOMER_ID);
    stripe.checkout.sessions.create.mockResolvedValue({ url: null });

    await expect(createCheckoutUrl(USER_ID, "monthly")).rejects.toThrow("without a URL");
  });
});

describe("createPortalUrl", () => {
  it("opens the customer's portal and returns to the app", async () => {
    expect(await createPortalUrl(CUSTOMER_ID)).toBe(PORTAL_URL);
    expect(stripe.billingPortal.sessions.create).toHaveBeenCalledExactlyOnceWith({
      customer: CUSTOMER_ID,
      return_url: `${APP_URL}/api/billing/return`,
    });
  });
});

describe("getSubscriptionSummary", () => {
  const PERIOD_END = "2027-02-01T00:00:00.000Z";
  const CANCEL_AT = "2027-03-01T00:00:00.000Z";
  const toSeconds = (date: string) => Date.parse(date) / 1000;

  // A schedule also has the current phase, and keeps the earlier ones.
  function createSchedule(nextPrice: unknown) {
    return {
      phases: [
        {
          start_date: toSeconds("2027-01-01T00:00:00.000Z"),
          items: [{ price: { recurring: { interval: "year" } } }],
        },
        { start_date: toSeconds(PERIOD_END), items: [{ price: nextPrice }] },
      ],
    };
  }

  function mockSubscription({
    status = "active",
    interval = "month",
    cancelAt = "",
    schedule = null as unknown,
  } = {}) {
    stripe.subscriptions.retrieve.mockResolvedValue({
      status,
      schedule,
      cancel_at: cancelAt ? toSeconds(cancelAt) : null,
      // Stays false for newer subscriptions, also when a cancellation is scheduled.
      cancel_at_period_end: false,
      items: {
        data: [{ current_period_end: toSeconds(PERIOD_END), price: { recurring: { interval } } }],
      },
    });
  }

  it.each([
    { interval: "month", period: "monthly" },
    { interval: "year", period: "yearly" },
  ])("shows the renewal of a $period subscription", async ({ interval, period }) => {
    mockSubscription({ interval });

    expect(await getSubscriptionSummary("sub_1")).toEqual({
      period,
      periodEnd: PERIOD_END,
      nextPeriod: null,
      isEnding: false,
      paymentFailed: false,
    });
    expect(stripe.subscriptions.retrieve).toHaveBeenCalledExactlyOnceWith("sub_1", {
      expand: ["schedule.phases.items.price"],
    });
  });

  it("shows a scheduled switch to monthly", async () => {
    mockSubscription({
      interval: "year",
      schedule: createSchedule({ recurring: { interval: "month" } }),
    });

    expect(await getSubscriptionSummary("sub_1")).toMatchObject({
      period: "yearly",
      periodEnd: PERIOD_END,
      nextPeriod: "monthly",
      isEnding: false,
    });
  });

  it.each([
    { name: "keeps the period", schedule: createSchedule({ recurring: { interval: "year" } }) },
    { name: "has a deleted price", schedule: createSchedule({ id: "price_1", deleted: true }) },
    { name: "has no next phase", schedule: { phases: [] } },
  ])("shows no switch if the schedule $name", async ({ schedule }) => {
    mockSubscription({ interval: "year", schedule });

    expect(await getSubscriptionSummary("sub_1")).toMatchObject({
      period: "yearly",
      nextPeriod: null,
    });
  });

  it("shows a scheduled cancellation", async () => {
    mockSubscription({ cancelAt: CANCEL_AT });

    expect(await getSubscriptionSummary("sub_1")).toMatchObject({
      periodEnd: CANCEL_AT,
      isEnding: true,
    });
  });

  it("shows a failed payment", async () => {
    mockSubscription({ status: "past_due" });

    expect(await getSubscriptionSummary("sub_1")).toMatchObject({
      isEnding: false,
      paymentFailed: true,
    });
  });
});

describe("cancelSubscriptions", () => {
  it("cancels every subscription that hasn't ended", async () => {
    mockSubscriptions(
      { id: "sub_1", status: "active" },
      { id: "sub_2", status: "incomplete_expired" },
      { id: "sub_3", status: "unpaid" },
    );

    await cancelSubscriptions(CUSTOMER_ID);

    expect(stripe.subscriptions.cancel.mock.calls).toEqual([["sub_1"], ["sub_3"]]);
  });

  it("passes on a failure, so the account isn't deleted with a running subscription", async () => {
    mockSubscriptions({ id: "sub_1", status: "active" });
    stripe.subscriptions.cancel.mockRejectedValue(new Error("Stripe unreachable"));

    await expect(cancelSubscriptions(CUSTOMER_ID)).rejects.toThrow("Stripe unreachable");
  });
});

describe("deleteStripeCustomer", () => {
  it("deletes the customer", async () => {
    await deleteStripeCustomer(CUSTOMER_ID);

    expect(stripe.customers.del).toHaveBeenCalledExactlyOnceWith(CUSTOMER_ID);
  });
});

describe("handleStripeEvent", () => {
  function createEvent(type: string, customer: unknown = CUSTOMER_ID) {
    return { type, data: { object: { customer } } } as never;
  }

  it.each([
    "checkout.session.completed",
    "customer.subscription.created",
    "customer.subscription.updated",
    "customer.subscription.deleted",
    "customer.subscription.paused",
    "customer.subscription.resumed",
  ])("updates the customer's plan for %s", async (type) => {
    mockSubscriptions({ id: "sub_1", status: "active" });

    await handleStripeEvent(createEvent(type));

    expect(saveSubscription).toHaveBeenCalledExactlyOnceWith(CUSTOMER_ID, "sub_1");
  });

  it("saves the current state from Stripe, not the one in a late event", async () => {
    mockSubscriptions({ id: "sub_2", status: "active" });

    await handleStripeEvent(createEvent("customer.subscription.deleted"));

    expect(saveSubscription).toHaveBeenCalledExactlyOnceWith(CUSTOMER_ID, "sub_2");
  });

  it("accepts a customer sent as an object", async () => {
    await handleStripeEvent(createEvent("customer.subscription.updated", { id: CUSTOMER_ID }));

    expect(saveSubscription).toHaveBeenCalledExactlyOnceWith(CUSTOMER_ID, null);
  });

  it.each([
    { name: "another event", event: createEvent("invoice.paid") },
    {
      name: "a checkout without a customer",
      event: createEvent("checkout.session.completed", null),
    },
  ])("ignores $name", async ({ event }) => {
    await handleStripeEvent(event);

    expect(stripe.subscriptions.list).not.toHaveBeenCalled();
    expect(saveSubscription).not.toHaveBeenCalled();
  });

  it("passes on a failure, so Stripe sends the event again", async () => {
    vi.mocked(saveSubscription).mockRejectedValue(new Error("Database unreachable"));

    await expect(handleStripeEvent(createEvent("customer.subscription.updated"))).rejects.toThrow(
      "Database unreachable",
    );
  });
});
