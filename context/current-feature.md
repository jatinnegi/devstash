# Current Feature

## Status

## Goals

## Notes

## History

<!-- Keep this updated. Earliest to latest -->

- **2026-12-13** — Initial setup: Next.js 16 (App Router) + Tailwind CSS v4 from Create Next App; removed default boilerplate assets; added `CLAUDE.md` and `context/` docs. Pushed to `origin/main`.
- **2026-12-14** — Dashboard UI Phase 1 (completed): initialized shadcn/ui (button, input, kbd, separator); added `(app)` route group with `/dashboard` layout, dark mode by default, `TopBar` with search and New Item button (display only), and "Sidebar" / "Main" placeholders.
- **2026-12-14** — Dashboard UI Phase 2 (completed): added shadcn/ui (sheet, avatar, collapsible, tooltip); collapsible sidebar (icon rail on desktop, `Sheet` drawer on mobile) toggled from the `TopBar`; item type links to `/items/[slug]` with counts; favorite and recent collections; user avatar area with settings link; `src/lib/item-types.ts` icon map; sidebar data from `src/lib/mock-data.ts`.
- **2026-12-14** — Dashboard UI Phase 3 (completed): added shadcn/ui (card, badge); `/dashboard` main area with 4 stats cards (items, collections, favorite items, favorite collections), recent collections grid (left border = dominant type color), pinned items and 10 recent items (linking to `?item=<id>`); dashboard reads in `src/data/dashboard.ts` backed by mock data; shared `TypeIcon` component; type color classes via `getItemTypeClasses` in `src/lib/item-types.ts`.
- **2026-12-15** — Prisma + Neon PostgreSQL setup (completed): Prisma 7.10.1 pinned (npm `latest` is 8.0 RC) with `@prisma/adapter-neon`; `prisma/schema.prisma` from overview §6 (`prisma-client` generator → `src/generated/prisma`, gitignored) with Auth.js models, cascade deletes and extra FK indexes (`Account.userId`, `Session.userId`, `Item.itemTypeId`, `Collection.defaultTypeId`); `prisma.config.ts` loads `dotenv/config`, uses the direct `DIRECT_URL` for the CLI and runs `tsx prisma/seed.ts`; app client singleton in `src/lib/db.ts` (`server-only`, pooled `DATABASE_URL`); initial migration `init` applied to the Neon development branch; idempotent seed of the 7 system item types from `SYSTEM_ITEM_TYPES` in `src/lib/item-types.ts`; `npm run db:test` (`scripts/test-db.ts`, read-only check) and `npm run db:studio` (Prisma Studio on port 5555); `.env.example` adds `DIRECT_URL`. Node upgraded to 26 (Prisma 7 does not support Node 23).
- **2026-12-15** — Seed data (completed): rewrote `prisma/seed.ts` from `context/features/seed-spec.md`; added `bcryptjs`; demo user `demo@devstash.io` (password hashed with bcrypt, 12 rounds; `isPro: false`; email verified); 7 system item types; 5 collections (React Patterns, AI Workflows, DevOps, Terminal Commands, Design Resources) with 18 items and 26 tags, `defaultTypeId` set per collection, and some favorite, pinned and recently used items; safe to re-run (upserts the demo user and replaces their items, collections and tags).
- **2026-12-16** — Dashboard collections (completed): recent collections (6 cards) and the Collections / Favorite Collections stats on `/dashboard` now read from Neon via Prisma in `src/lib/db/collections.ts` (`getRecentCollections`, `getCollectionStats`), fetched directly in the server component; card border color = most-used item type in the collection (falls back to `defaultType` when empty) with small icons for every type it contains; `src/lib/db/user.ts` `getCurrentUserId()` resolves the seeded demo user until Auth.js is set up and calls `connection()` to mark it request-time under `cacheComponents`; added `dashboard/loading.tsx` skeleton (Suspense boundary, fixes the "Blocking Route" prerender error) and shadcn `skeleton`. Item stats, pinned and recent items and the sidebar are still mock data.
