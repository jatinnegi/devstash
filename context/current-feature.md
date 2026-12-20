# Current Feature: Collection Query Performance + Code Scan Quick Wins

## Status

In Progress

## Goals

Fixes from the 2026-12-19 code-scanner audit (findings #1, #2, #6 and #7).

1. **Stop loading every item row to build collection cards (#1).** `getRecentCollections` and `getSidebarCollections` in `src/lib/db/collections.ts` select every `ItemCollection` → `Item` → `ItemType` row, only to count items and pick the most-used type. `getSidebarCollections` runs on every `(app)` page, and its favorites query has no limit.
   - Get the item count from `_count: { select: { items: true } }`.
   - Get the per-type counts for the returned collections from one grouped query, scoped by `userId`. Look up type details (`id`, `name`, `icon`, `color`) from a single read of the item types instead of repeating them on every row.
   - Keep the output identical: same `DashboardCollection` / `SidebarCollection` shapes, same type ranking (count desc, then name asc), and the same `defaultType` fallback for empty collections.
2. **Split the shared collection logic out of `collections.ts` (#2).**
   - Move the type ranking and a `getDominantType` helper, which falls back to `defaultType` when the collection is empty, into `src/lib/db/collection-types.ts` (server-only).
   - The dashboard and sidebar reads both call it instead of repeating the fallback (currently lines 57 and 95).
   - `getRecentCollections`, `getSidebarCollections` and `getCollectionStats` keep their names and signatures, so callers don't change.
3. **Quick wins (no behavior change):**
   - Remove the leftover `/* config options here */` comment from `next.config.ts` (#6).
   - `scripts/test-db.ts` (#7): read `DATABASE_URL` through `getConnectionString(): string` so it stays narrowed inside functions, and drop the `as string` cast. Run the 5 row counts with `Promise.all`.

## Notes

- **Not included:**
  - **#3 favorite star / logo colors → theme tokens:** left as they are on purpose in the Themes feature; it's a design change.
  - **#4 duplicated type hex values:** they're there on purpose so Tailwind can find the classes; fixing it needs a token or build-check design.
  - **#8 limit on pinned items:** changes what's shown, and an index change needs a migration.
  - **#9 parallel seed writes:** dev-only, small gain.
- **#5 dependencies are not a quick win:**
  - `shadcn` must stay in `dependencies` because `src/app/globals.css` imports `shadcn/tailwind.css` at build time.
  - Bumping `@types/node` from `^20` to the Node 26 version should be a separate change.
- **Verify:**
  - Dashboard collection cards and sidebar collections look the same as before: counts, border and dot colors, and type icons, including an empty collection, which should use `defaultType`.
  - `npm run db:test` output is unchanged.
  - `npm run build` and `npm run lint` pass.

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
- **2026-12-19** — Pro badge in sidebar (completed): subtle uppercase "PRO" badge (shadcn `Badge`, outline variant, muted 10px text) next to the Files and Images types in the sidebar via new `src/components/layout/ProBadge.tsx`; driven by the `pro` flag in `SYSTEM_ITEM_TYPES` through `isProItemType` in `src/lib/item-types.ts` (system types only, so custom types are never flagged); `getItemTypesWithCounts` adds `isPro` to `SidebarItemType`; `SidebarLink` gains an optional `badge` slot after the label (hidden in the collapsed rail). Display only, no plan enforcement.
