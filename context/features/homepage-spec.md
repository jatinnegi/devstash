# Homepage

## Overview

Build the real homepage at `/` from the mockup in `prototypes/homepage/`. Same sections, copy, layout, animations and breakpoints, rebuilt with the app's stack. The mockup stays in the repo as a reference.

## Requirements

- Create `src/app/(marketing)/page.tsx` and remove the placeholder `src/app/page.tsx` (both resolve to `/`)
- Sections in order: navigation, hero, features, AI, pricing, item types, call to action, footer
- Put components in `src/components/marketing/`, one per section
- Set the page title and description from the mockup
- Public page: no session check or database query, so it can be prerendered
- Light and dark mode through the existing theme setup, including a theme the user chose in the settings

## Server and Client Components

The page and its sections are server components. Only these parts are client components, kept as small as possible:

- `MarketingNav`: more opaque on scroll, mobile menu below 768px
- `ChaosIcons`: the drifting icons in the hero (`requestAnimationFrame`, only while on screen)
- `PricingPlans`: monthly/yearly toggle
- `Reveal`: fade-in on scroll, wraps server-rendered children

## Styling

- Tailwind and shadcn/ui (`Button` styles, `Badge`, `Card`, `ToggleGroup`, `DropdownMenu` or `Sheet`); don't copy `styles.css`
- Use the theme tokens in `globals.css`, not the mockup's copies. Add only what is missing there, such as keyframes and the gradient text
- Links that look like buttons use `Link` with `buttonVariants`, as in `TopBar`

## Clean and DRY

- Reuse `AppLogo`, `TypeIcon`, `ProBadge` and lucide icons; only the brand logos (Notion, GitHub, Slack, VS Code) need inline SVGs
- Item type names, icons and colors come from `src/lib/item-types.ts`. Add missing class variants (such as the top border) there
- Keep repeated content (nav links, features, AI checklist, plans, footer links) in typed arrays and map over them
- Share the section header and the plan/checklist rows instead of repeating the markup

## Links

| Element | Goes to |
| --- | --- |
| Logo (nav and footer) | `/` |
| Features, See Features | `#features` |
| AI | `#ai` |
| Pricing | `#pricing` |
| Sign In | `/sign-in` |
| Get Started (nav, hero, Free plan, call to action, footer) | `/register` |
| Get Pro | `/register`, until Stripe billing exists |

- Signed-in users need no special handling: `/sign-in` and `/register` already redirect to `/dashboard`
- Leave out the footer's Legal column (Privacy, Terms) until those pages exist. No `#` placeholder links

## Accessibility

- Keep the mockup's skip link, heading order, landmarks and labels for the decorative visuals
- Reduced motion turns off all animations and smooth scrolling
- Content is visible without JavaScript; `Reveal` only hides elements after it has loaded
- Section anchors aren't covered by the fixed navigation

## Notes

- `cacheComponents` is on, so reading the current year in the footer needs a cached component (`"use cache"`) to keep the page prerendered
- Clean up the animation frame, observers and listeners in effects, because Next.js keeps visited pages mounted but hidden
- The page advertises features that aren't built yet (AI, export, full content search). Keep the copy for now, but review it before launch
- Out of scope: the `/pricing` page, Stripe checkout, Privacy and Terms pages

## References

- `prototypes/homepage/` (`index.html`, `styles.css`, `script.js`)
- @context/features/homepage-mockup-spec.md
