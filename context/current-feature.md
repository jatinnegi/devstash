# Current Feature: Pro Badge in Sidebar

## Status

In Progress

## Goals

- Show a "PRO" badge next to the Files and Images system types in the sidebar
- Use the shadcn/ui `Badge` component (already installed)
- Badge is clean and subtle, text is all uppercase ("PRO")

## Notes

- Spec: `context/features/pro-badge-sidebar-spec.md`
- Drive the badge from the `pro` flag in `SYSTEM_ITEM_TYPES` (`src/lib/item-types.ts`) rather than hardcoding the type names
- Display only: no plan gating or enforcement in this feature

## History

<!-- Keep this updated. Earliest to latest -->

- **2026-12-13** — Initial setup: Next.js 16 (App Router) + Tailwind CSS v4 from Create Next App; removed default boilerplate assets; added `CLAUDE.md` and `context/` docs. Pushed to `origin/main`.
- **2026-12-14** — Dashboard UI Phase 1 (completed): initialized shadcn/ui (button, input, kbd, separator); added `(app)` route group with `/dashboard` layout, dark mode by default, `TopBar` with search and New Item button (display only), and "Sidebar" / "Main" placeholders.
- **2026-12-14** — Dashboard UI Phase 2 (completed): added shadcn/ui (sheet, avatar, collapsible, tooltip); collapsible sidebar (icon rail on desktop, `Sheet` drawer on mobile) toggled from the `TopBar`; item type links to `/items/[slug]` with counts; favorite and recent collections; user avatar area with settings link; `src/lib/item-types.ts` icon map; sidebar data from `src/lib/mock-data.ts`.
- **2026-12-14** — Dashboard UI Phase 3 (completed): added shadcn/ui (card, badge); `/dashboard` main area with 4 stats cards (items, collections, favorite items, favorite collections), recent collections grid (left border = dominant type color), pinned items and 10 recent items (linking to `?item=<id>`); dashboard reads in `src/data/dashboard.ts` backed by mock data; shared `TypeIcon` component; type color classes via `getItemTypeClasses` in `src/lib/item-types.ts`.
- **2026-12-15** — Prisma + Neon PostgreSQL setup (completed): Prisma 7.10.1 pinned (npm `latest` is 8.0 RC) with `@prisma/adapter-neon`; `prisma/schema.prisma` from overview §6 (`prisma-client` generator → `src/generated/prisma`, gitignored) with Auth.js models, cascade deletes and extra FK indexes (`Account.userId`, `Session.userId`, `Item.itemTypeId`, `Collection.defaultTypeId`); `prisma.config.ts` loads `dotenv/config`, uses the direct `DIRECT_URL` for the CLI and runs `tsx prisma/seed.ts`; app client singleton in `src/lib/db.ts` (`server-only`, pooled `DATABASE_URL`); initial migration `init` applied to the Neon development branch; idempotent seed of the 7 system item types from `SYSTEM_ITEM_TYPES` in `src/lib/item-types.ts`; `npm run db:test` (`scripts/test-db.ts`, read-only check) and `npm run db:studio` (Prisma Studio on port 5555); `.env.example` adds `DIRECT_URL`. Node upgraded to 26 (Prisma 7 does not support Node 23).
- **2026-12-15** — Seed data (completed): rewrote `prisma/seed.ts` from `context/features/seed-spec.md`; added `bcryptjs`; demo user `demo@devstash.io` (password hashed with bcrypt, 12 rounds; `isPro: false`; email verified); 7 system item types; 5 collections (React Patterns, AI Workflows, DevOps, Terminal Commands, Design Resources) with 18 items and 26 tags, `defaultTypeId` set per collection, and some favorite, pinned and recently used items; safe to re-run (upserts the demo user and replaces their items, collections and tags).
- **2026-12-16** — Dashboard collections (completed): recent collections (6 cards) and the Collections / Favorite Collections stats on `/dashboard` now read from Neon via Prisma in `src/lib/db/collections.ts` (`getRecentCollections`, `getCollectionStats`), fetched directly in the server component; card border color = most-used item type in the collection (falls back to `defaultType` when empty) with small icons for every type it contains; `src/lib/db/user.ts` `getCurrentUserId()` resolves the seeded demo user until Auth.js is set up and calls `connection()` to mark it request-time under `cacheComponents`; added `dashboard/loading.tsx` skeleton (Suspense boundary, fixes the "Blocking Route" prerender error) and shadcn `skeleton`. Item stats, pinned and recent items and the sidebar are still mock data.
- **2026-12-16** — Dashboard items (completed): pinned items, 10 recent items and the Items / Favorite Items stats on `/dashboard` now read from Neon via Prisma in `src/lib/db/items.ts` (`getPinnedItems`, `getRecentItems`, `getItemStats`), fetched in parallel with the collection reads in the server component; recent items ordered by `lastUsedAt` desc (nulls last) then `createdAt` desc; item card icon/border from the item type, tags sorted by name; pinned section hidden when empty; removed the mock-backed `src/data/dashboard.ts` and the `DashboardItemData` type. The sidebar is still mock data.
- **2026-12-17** — Stats sidebar (completed): sidebar item types and collections now read from Neon via Prisma; `getItemTypesWithCounts` in `src/lib/db/items.ts` (system + user types with the user's item counts, order Snippets, Prompts, Commands, Notes, Files, Images, Links via `getItemTypeSortIndex` in `src/lib/item-types.ts`); `getSidebarCollections` in `src/lib/db/collections.ts` (all favorites + 5 most recently updated non-favorites); favorites show star → name → item count, recent show a dot in the most-used item type's color (falls back to `defaultType`) → name → item count; server `AppSidebar` loads the data behind a Suspense boundary with a `SidebarSkeleton` fallback; `SidebarLink` now renders a count of 0; `src/lib/mock-data.ts` trimmed to the sidebar user (still mock until Auth.js).
- **2026-12-17** — Themes (completed): light and dark mode follow the OS setting (system preference is the default) and switch live; CSS-only, so no JS and no flash on load: the Tailwind `dark` variant and dark tokens use `@media (prefers-color-scheme: dark)` in `src/app/globals.css`, with `color-scheme` set for native controls; removed the hardcoded `dark` class from `<html>`; light palette tuned (off-white background with white cards, light gray sidebar, blue sidebar accent as in dark mode, darker muted text); `viewport.themeColor` follows the theme; item type colors, logo gradient and favorite stars are unchanged in both modes. No manual theme picker yet: the settings page will need a class-based switch such as `next-themes`.
