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
