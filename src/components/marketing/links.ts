export interface MarketingLink {
  label: string;
  href: string;
}

// With the leading slash, the sections also open from other pages, such as sign-in.
const FEATURES: MarketingLink = { label: "Features", href: "/#features" };
const AI: MarketingLink = { label: "AI", href: "/#ai" };
const PRICING: MarketingLink = { label: "Pricing", href: "/#pricing" };

export const SIGN_IN: MarketingLink = { label: "Sign In", href: "/sign-in" };
export const GET_STARTED: MarketingLink = { label: "Get Started", href: "/register" };

export const NAV_LINKS = [FEATURES, PRICING];

export const FOOTER_COLUMNS = [
  { id: "footer-product", title: "Product", links: [FEATURES, AI, PRICING] },
  { id: "footer-account", title: "Account", links: [SIGN_IN, GET_STARTED] },
];
