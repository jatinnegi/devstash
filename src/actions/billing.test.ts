import { beforeEach, describe, expect, it, vi } from "vitest";

import { openBillingPortal, startCheckout } from "@/actions/billing";
import { auth } from "@/auth";
import { createCheckoutUrl, createPortalUrl } from "@/lib/billing";
import { getBillingAccount } from "@/lib/db/billing";

vi.mock("@/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/billing", () => ({ createCheckoutUrl: vi.fn(), createPortalUrl: vi.fn() }));
vi.mock("@/lib/db/billing", () => ({ getBillingAccount: vi.fn() }));

const USER_ID = "user1";
const CUSTOMER_ID = "cus_1";
const CHECKOUT_URL = "https://checkout.stripe.test/session";
const PORTAL_URL = "https://billing.stripe.test/session";

function mockSession(session: { user: { id: string } } | null) {
  // `auth` has several overloads; the action uses the one that returns the session.
  vi.mocked(auth).mockResolvedValue(session as never);
}

function mockCustomer(stripeCustomerId: string | null) {
  vi.mocked(getBillingAccount).mockResolvedValue({
    name: "Ada",
    email: "ada@example.com",
    isPro: false,
    stripeCustomerId,
    stripeSubscriptionId: null,
  });
}

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  mockSession({ user: { id: USER_ID } });
  mockCustomer(CUSTOMER_ID);
  vi.mocked(createCheckoutUrl).mockResolvedValue(CHECKOUT_URL);
  vi.mocked(createPortalUrl).mockResolvedValue(PORTAL_URL);
});

describe("startCheckout", () => {
  it.each(["monthly", "yearly"] as const)(
    "returns the %s checkout of the signed-in user",
    async (period) => {
      expect(await startCheckout(period)).toEqual({ success: true, data: { url: CHECKOUT_URL } });
      expect(createCheckoutUrl).toHaveBeenCalledExactlyOnceWith(USER_ID, period);
    },
  );

  it("rejects a signed-out user without calling Stripe", async () => {
    mockSession(null);

    expect(await startCheckout("monthly")).toEqual({
      success: false,
      error: "You're signed out. Sign in again to upgrade.",
    });
    expect(createCheckoutUrl).not.toHaveBeenCalled();
  });

  it.each(["weekly", "price_123", "", undefined])("rejects the period %j", async (period) => {
    expect(await startCheckout(period as never)).toEqual({
      success: false,
      error: "Choose monthly or yearly billing.",
    });
    expect(createCheckoutUrl).not.toHaveBeenCalled();
  });

  it("returns a general error when Stripe fails", async () => {
    vi.mocked(createCheckoutUrl).mockRejectedValue(new Error("Stripe unreachable"));

    expect(await startCheckout("monthly")).toEqual({
      success: false,
      error: "Could not open the checkout. Please try again.",
    });
  });
});

describe("openBillingPortal", () => {
  it("returns the portal of the signed-in user's customer", async () => {
    expect(await openBillingPortal()).toEqual({ success: true, data: { url: PORTAL_URL } });
    expect(getBillingAccount).toHaveBeenCalledExactlyOnceWith(USER_ID);
    expect(createPortalUrl).toHaveBeenCalledExactlyOnceWith(CUSTOMER_ID);
  });

  it("rejects a signed-out user without reading the account", async () => {
    mockSession(null);

    expect(await openBillingPortal()).toEqual({
      success: false,
      error: "You're signed out. Sign in again to manage billing.",
    });
    expect(getBillingAccount).not.toHaveBeenCalled();
    expect(createPortalUrl).not.toHaveBeenCalled();
  });

  it("rejects a user who never opened the checkout", async () => {
    mockCustomer(null);

    expect(await openBillingPortal()).toEqual({
      success: false,
      error: "This account has no billing details yet.",
    });
    expect(createPortalUrl).not.toHaveBeenCalled();
  });

  it("returns a general error when Stripe fails", async () => {
    vi.mocked(createPortalUrl).mockRejectedValue(new Error("Stripe unreachable"));

    expect(await openBillingPortal()).toEqual({
      success: false,
      error: "Could not open the billing page. Please try again.",
    });
  });
});
