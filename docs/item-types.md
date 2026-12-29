# Item Types

Reference for the 7 system item types in DevStash. Checked against the code on 2026-12-25.

Statements marked **(planned)** come from `context/project-overview.md` and are not built yet. Today the app only displays items: creating and editing items, the item drawer, `/items/[type]` pages, file uploads and plan limits do not exist in the code.

## Overview

| Type    | Icon (Lucide) | Color               | Content type | URL slug   | Plan | Seeded demo items |
| ------- | ------------- | ------------------- | ------------ | ---------- | ---- | ----------------- |
| snippet | `Code`        | `#3b82f6` (blue)    | `TEXT`       | `snippets` | Free | 4                 |
| prompt  | `Sparkles`    | `#8b5cf6` (purple)  | `TEXT`       | `prompts`  | Free | 3                 |
| command | `Terminal`    | `#f97316` (orange)  | `TEXT`       | `commands` | Free | 5                 |
| note    | `StickyNote`  | `#fde047` (yellow)  | `TEXT`       | `notes`    | Free | 0                 |
| link    | `Link`        | `#10b981` (emerald) | `URL`        | `links`    | Free | 6                 |
| file    | `File`        | `#6b7280` (gray)    | `FILE`       | `files`    | Pro  | 0                 |
| image   | `Image`       | `#ec4899` (pink)    | `FILE`       | `images`   | Pro  | 0                 |

The source of truth is `SYSTEM_ITEM_TYPES` in `src/lib/item-types.ts`. `prisma/seed.ts` writes these types to the `ItemType` table with `isSystem: true` and `userId: null`.

## The types

"Key fields" lists the fields that matter for each type, in addition to the [shared properties](#shared-properties).

### snippet

- **Purpose:** reusable code, such as hooks, utilities and config files.
- **Key fields:** `content` (the code), `language`. The seed uses `typescript` and `yaml`.
- **Planned:** code editor with syntax highlighting (Monaco), importing code from a file, AI "explain code".

### prompt

- **Purpose:** AI prompts, system messages and workflows.
- **Key fields:** `content` (the prompt text). The seed leaves `language` empty and uses `{{code}}` as a placeholder in the text; no code processes it.
- **Planned:** AI summary and prompt optimizer.

### command

- **Purpose:** terminal commands to look up and reuse.
- **Key fields:** `content` (the command), `language`. The seed uses `bash`.
- **Planned:** AI "explain code".

### note

- **Purpose:** free-form text, such as explanations and course notes.
- **Key fields:** `content` (Markdown).
- **Planned:** Markdown editor, AI summary.

### link

- **Purpose:** bookmarks to documentation, tools and references.
- **Key fields:** `url` (required). `content` is optional and can hold notes about the link. The seed leaves it empty.

### file

- **Purpose:** uploaded files.
- **Key fields:** `fileUrl` (Cloudflare R2 key or URL), `fileName`, `fileSize` (bytes).
- **Planned:** upload directly to R2 with a presigned URL (Pro), AI summary.

### image

- **Purpose:** uploaded images.
- **Key fields:** the same as file: `fileUrl`, `fileName`, `fileSize`.
- **Planned:** the same upload flow as file (Pro).

File and image store the same fields, so only the item type tells them apart. The schema has no field for MIME type or image dimensions.

## Content classification

`Item.contentType` is an enum (`ContentType`) that says which fields hold the item's data:

| Content type | Types                          | Required                            | Optional   | Must be null                                   |
| ------------ | ------------------------------ | ----------------------------------- | ---------- | ---------------------------------------------- |
| `TEXT`       | snippet, prompt, command, note | `content`                           | `language` | `url`, `fileUrl`, `fileName`, `fileSize`       |
| `URL`        | link                           | `url`                               | `content`  | `fileUrl`, `fileName`, `fileSize` (see below)  |
| `FILE`       | file, image                    | `fileUrl`, `fileName`, `fileSize`   | none       | `content`                                      |

The overview only states the null rules for `TEXT` (`url` and `file*`) and `FILE` (`content`). The `URL` null rule is inferred from the field comments in the schema.

**The database does not enforce any of this.** All six content fields are nullable, and nothing checks that `contentType` matches the item's type. The code that creates and updates items has to do both.

## Shared properties

Every item has these fields, whatever its type:

| Field                    | Notes                                                    |
| ------------------------ | -------------------------------------------------------- |
| `id`                     | cuid                                                     |
| `title`                  | Required                                                 |
| `description`            | Optional                                                 |
| `contentType`            | Required, see above                                      |
| `itemTypeId`             | Required, exactly one type per item                      |
| `userId`                 | Owner; deleting the user deletes the item                |
| `isFavorite`, `isPinned` | Default `false`                                          |
| `lastUsedAt`             | Null until used; sorts recent items on the dashboard     |
| `tags`                   | Many-to-many; tag names are unique per user              |
| `collections`            | Many-to-many through `ItemCollection`                    |
| `createdAt`, `updatedAt` | Set automatically                                        |

## Display

### The same for every type

`ItemCard` uses one layout for all types: icon, title, pin and favorite markers, description, tags and created date. The dashboard query does not load `contentType` or any content field, so cards never show code, URLs or file details.

### Different per type

| Where                               | What changes                                                                        |
| ----------------------------------- | ----------------------------------------------------------------------------------- |
| Item card                           | Left border color, icon, icon color, icon background (type color at 10%)            |
| Collection card                     | Left border color of the most common type, plus an icon for each type it contains   |
| Sidebar types                       | Icon and color, label from the slug, item count, "PRO" badge on Files and Images    |
| Sidebar recent collections          | Dot in the color of the most common type                                            |
| Profile usage stats                 | Icon, color and item count per type                                                 |

For a collection's most common type, ties go to the alphabetically first name, and empty collections use `defaultType`.

Types are listed in the order snippet, prompt, command, note, file, image, link. This is `ITEM_TYPE_DISPLAY_ORDER`, which differs from the order in `SYSTEM_ITEM_TYPES` (link comes before file and image there).

### Planned

- A drawer, opened with `?item=<id>`, to view and create items. Cards already link to it, but nothing reads the parameter yet.
- A code editor (Monaco) with syntax highlighting for snippets and commands, and a Markdown editor for prompts and notes.

## Things to know before building on this

- **Colors are stored in three places:** `SYSTEM_ITEM_TYPES`, `ITEM_TYPE_CLASSES` (static Tailwind classes for borders and backgrounds) and the `ItemType` table. Changing a color means editing both constants and running the seed again. `npm run db:seed` also replaces the demo user's content.
- **`contentType` and `pro` are not in the `ItemType` table.** They exist only in `SYSTEM_ITEM_TYPES`, so custom types will need another way to define their content type.
- **Custom types have limited display support.** Icons other than the seven above fall back to `File`, and names other than the seven above get a neutral border and background. The icon color still comes from the database.
- **"Pro" is only a badge today.** `isProItemType` controls the sidebar badge; nothing blocks free users.
- **System types are not protected from duplicates by the database.** The unique constraint on `[userId, slug]` does not apply when `userId` is null, so the seed looks up existing types by slug.

## Sources

- `context/project-overview.md` (§5.1, §5.2, §5.6, §6)
- `prisma/schema.prisma` (`ContentType`, `ItemType`, `Item`)
- `prisma/seed.ts`
- `src/lib/item-types.ts`
- `src/lib/db/items.ts`, `src/lib/db/collection-types.ts`
- `src/components/dashboard/`, `src/components/layout/`, `src/components/profile/UsageStats.tsx`, `src/components/shared/TypeIcon.tsx`

The research prompt also lists `src/lib/constants.tsx`. That file does not exist; the constants are in `src/lib/item-types.ts`. The demo item counts come from the seed file, not from a database query.
