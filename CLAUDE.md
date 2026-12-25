# DevStash

A developer knowledge hub for snippets, commands, prompts, notes, files, images, links and custom types.

## Context Files

Read the following to get the full context of the project:

- @context/project-overview.md
- @context/coding-standards.md
- @context/ai-interactions.md
- @context/current-feature.md

## Commands

- `npm run dev` — start the dev server (Turbopack) at http://localhost:3000
- `npm run build` — production build (also runs type checking)
- `npm run start` — serve the production build
- `npm run lint` — ESLint (flat config in `eslint.config.mjs`, extends `eslint-config-next` core-web-vitals + typescript)
- `npm test` — run the unit tests once (Vitest); `npm test -- <path>` runs one file
- `npm run test:watch` — re-run affected tests on every change
- `npm run db:seed` — seed the system item types and demo data (replaces the demo user's items, collections and tags)
- `npm run db:test` — read-only database check
- `npm run db:delete-users` — list every user except the demo user; add `-- --confirm` to delete them and their content
- `npm run db:studio` — open Prisma Studio on port 5555

Unit tests cover server actions and utilities only, not components (see Testing in `context/coding-standards.md`).

## Neon Database (MCP)

When using the Neon MCP server, always target:

- **Project:** `devstash` (project ID `floral-firefly-11153990`)
- **Branch:** `development` (branch ID `br-late-mountain-bds4l0w0`)

Rules:

- Always pass `project_id` and `branch_id` explicitly on every Neon MCP call. Never omit `branch_id`: when it's left out, Neon uses the default branch, which is **production**.
- **Never touch the `production` branch** (`br-morning-pond-bduizs4s`) unless I name production in that request. That means no reads, no writes, no schema changes and no branch operations. Permission given once only covers that one request.
- On the development branch, read-only queries are fine. Ask before running SQL that writes, deletes or changes the schema.
- All schema changes still go through Prisma migrations (see the Database Rules in `context/project-overview.md`). Never change the schema directly through the MCP.
