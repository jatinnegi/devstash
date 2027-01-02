# DevStash — Project Overview

> Context file for AI coding assistants. Linked from `CLAUDE.md`.
> This is the source of truth for product scope, data model, structure and conventions.
> If code and this file disagree, ask before changing either.

---

## 1. Product Summary

**DevStash** is a SaaS that gives developers one fast, searchable, AI-enhanced hub for their dev knowledge: code snippets, AI prompts, notes, terminal commands, links, files and images.

**Problem it solves:** developer resources are scattered (VS Code, Notion, chat histories, bookmarks, `.txt` files, gists, bash history), causing context switching and lost knowledge.

**Target users**

| Persona                    | Needs                                              |
| -------------------------- | -------------------------------------------------- |
| Everyday Developer         | Quickly grab snippets, prompts, commands, links    |
| AI-first Developer         | Save prompts, contexts, workflows, system messages |
| Content Creator / Educator | Store code blocks, explanations, course notes      |
| Full-stack Builder         | Collect patterns, boilerplates, API examples       |

---

## 2. Tech Stack

| Layer        | Choice                                      | Notes                                                |
| ------------ | ------------------------------------------- | ---------------------------------------------------- |
| Framework    | Next.js 16 (App Router), React 19           | SSR pages + client components where interactive      |
| Language     | TypeScript (`strict`)                       |                                                      |
| Backend      | Server Actions + Route Handlers (`app/api`) | Single repo, no separate backend                     |
| Database     | Neon (serverless PostgreSQL)                |                                                      |
| ORM          | Prisma 7                                    | Read current Prisma 7 docs before config changes     |
| Auth         | Auth.js / NextAuth v5                       | Credentials (email/password) + GitHub OAuth          |
| File storage | Cloudflare R2 (S3-compatible)               | Presigned uploads                                    |
| AI           | OpenAI `gpt-5-nano`                         | Pro only                                             |
| Email        | Resend                                      | Verification and password reset emails               |
| Payments     | Stripe subscriptions                        | Webhooks update `User.isPro`                         |
| Styling      | Tailwind CSS v4 + shadcn/ui                 | CSS-first config (`@theme`), no `tailwind.config.js` |
| Theme        | next-themes                                 | Light, dark or system; saved per browser             |
| Icons        | lucide-react                                |                                                      |
| Code editor  | Monaco Editor                               | Snippets and commands, read-only and edit modes      |
| Markdown     | react-markdown + remark-gfm + remark-breaks | Prompts and notes                                    |
| Validation   | Zod                                         | All server input                                     |
| Testing      | Vitest                                      | Unit tests for server actions and utilities only     |
| Rate limiting | Upstash Redis + `@upstash/ratelimit`       | Auth endpoints only; Redis is not used as a cache    |

**Version cautions:** Prisma 7, Next.js 16 and Tailwind v4 all have breaking changes from older versions. Do not copy patterns from older tutorials; check the official docs (links in §14).

---

## 3. Architecture

```mermaid
flowchart LR
    B[Browser] --> N[Next.js 16 App]
    N --> SA[Server Components / Server Actions / Route Handlers]
    SA --> P[Prisma 7] --> DB[(Neon Postgres)]
    SA --> AUTH[Auth.js v5] --> GH[GitHub OAuth]
    SA --> RL[(Upstash Redis)]
    SA --> R2[(Cloudflare R2)]
    SA --> AI[OpenAI gpt-5-nano]
    SA --> ST[Stripe]
    ST -. webhook .-> SA
```

**File upload flow (Pro):**

1. Client requests upload (`POST /api/upload`) → server checks auth, `isPro`, extension, MIME type and size.
2. Server returns an object key (`<userId>/<random>.<ext>`) + an R2 presigned PUT URL (5 minutes, only valid for that type and size).
3. Client uploads directly to R2, as soon as the file is chosen.
4. Client creates the item → server checks the key's owner and the stored file's real size and type, then creates `Item` with `contentType = FILE` and the key in `fileUrl`.

**File access:** only through `GET /api/items/[id]/file`, which checks the owner and always sends a download. Never link to the bucket's public URL. Deleting an item deletes its file; deleting an account deletes everything under `<userId>/`. Files that were uploaded but never saved as an item are not cleaned up yet.

---

## 4. Project Structure

```
devstash/
├── CLAUDE.md                     # AI assistant instructions (links this file)
├── context/
│   ├── project-overview.md       # ← this file
│   ├── ai-interactions.md        # AI assistant guidelines + feature workflow
│   ├── coding-standards.md
│   ├── current-feature.md        # Active feature + history
│   ├── features/                 # Feature specs
│   ├── fixes/                    # Fix specs
│   ├── research/                 # Research prompts for the `research` skill (output goes to `docs/`)
│   └── screenshots/              # UI reference screenshots
├── docs/                         # Research output (item types, item CRUD)
│   └── audit-results/            # Reports from the `auth-auditor` agent
├── prisma/
│   ├── schema.prisma             # Data model (§6)
│   ├── migrations/               # Generated by `prisma migrate dev` — never edit by hand
│   └── seed.ts                   # System item types + demo data
├── prisma.config.ts              # Prisma 7 config (datasource URL, seed, paths)
├── prototypes/
│   └── homepage/                 # Static mockup of the landing page (HTML, CSS, JavaScript), not part of the app
├── public/                       # Static assets
├── scripts/
│   ├── delete-users.ts           # `npm run db:delete-users` delete all users except the demo user (dry run by default)
│   └── test-db.ts                # `npm run db:test` read-only DB check
├── src/
│   ├── app/
│   │   ├── (marketing)/
│   │   │   ├── page.tsx          # Landing page
│   │   │   └── pricing/page.tsx
│   │   ├── (auth)/
│   │   │   ├── sign-in/page.tsx
│   │   │   ├── register/page.tsx
│   │   │   ├── forgot-password/page.tsx  # Request a password reset email
│   │   │   └── reset-password/page.tsx   # Set a new password from the emailed link
│   │   ├── (app)/                # Authenticated app shell
│   │   │   ├── layout.tsx        # Sidebar + main + item drawer
│   │   │   ├── dashboard/page.tsx
│   │   │   ├── items/[type]/page.tsx        # /items/snippets, /items/prompts …
│   │   │   ├── collections/page.tsx
│   │   │   ├── collections/[id]/page.tsx
│   │   │   ├── favorites/page.tsx
│   │   │   ├── search/page.tsx
│   │   │   ├── profile/page.tsx             # Profile, usage, export
│   │   │   └── settings/page.tsx            # Theme, editor preferences, billing, change password, delete account
│   │   ├── api/
│   │   │   ├── auth/[...nextauth]/route.ts
│   │   │   ├── auth/register/route.ts       # Email/password registration (sends verification email)
│   │   │   ├── auth/verify-email/route.ts   # Email verification link target
│   │   │   ├── items/[id]/route.ts          # Full item for the drawer
│   │   │   ├── items/[id]/file/route.ts     # Download proxy for the item's file
│   │   │   ├── upload/route.ts              # R2 presigned URLs
│   │   │   ├── ai/[action]/route.ts         # tag | summary | explain | optimize
│   │   │   ├── export/route.ts              # JSON / ZIP export
│   │   │   ├── billing/return/route.ts      # Return from Stripe: updates the plan, then opens the settings
│   │   │   └── webhooks/stripe/route.ts     # Stripe events (signature checked)
│   │   ├── globals.css           # Tailwind v4 + theme tokens
│   │   ├── error.tsx             # Error page; (app) and (auth) have their own
│   │   └── layout.tsx            # Root layout, theme provider, toaster
│   ├── actions/                  # Server Actions (mutations)
│   │   ├── auth.ts               # Sign in (credentials, GitHub), sign out, password reset
│   │   ├── profile.ts            # Change password, delete account (also cancels the subscription)
│   │   ├── billing.ts            # Open the Stripe checkout or customer portal
│   │   ├── items.ts              # Create, update, delete, favorite or pin an item
│   │   ├── collections.ts        # Create, update, delete or favorite a collection
│   │   ├── editor-preferences.ts # Save the code editor preferences
│   │   └── tags.ts
│   ├── components/
│   │   ├── ui/                   # shadcn/ui primitives (generated)
│   │   ├── auth/                 # SignInForm, RegisterForm, GitHubSignInButton, ResetOnLeave
│   │   ├── layout/               # AppSidebar, Sidebar, TopBar, BrowserThemeColor
│   │   ├── dashboard/            # StatsCards, CollectionCard, DashboardSection
│   │   ├── items/                # ItemCard, ItemList, ImageCard, ImageGallery, FavoriteItemButton, ItemDrawer, ItemEditForm, NewItemDialog, FileUpload
│   │   ├── collections/          # NewCollectionDialog, EditCollectionDialog, DeleteCollectionDialog, CollectionMenu, CollectionGrid, CollectionPicker, CollectionOptionsProvider
│   │   ├── editor/               # CodeEditor (Monaco), MarkdownEditor, EditorPreferencesContext, Monaco themes
│   │   ├── favorites/            # FavoriteItems, FavoriteCollections, FavoritesSection, FavoriteRow
│   │   ├── marketing/            # Landing page: one component per section (Hero, Features, …), MarketingNav (also on the auth pages), ChaosIcons, PricingPlans, Reveal
│   │   ├── search/               # SearchBar (opens the command palette), SearchPalette, SearchResults, HighlightedText
│   │   ├── profile/              # ProfileInfo, UsageStats
│   │   ├── settings/             # ThemePicker, EditorPreferencesForm, BillingSection, UpgradeButtons, ManageBillingButton, ChangePasswordDialog, DeleteAccountDialog
│   │   └── shared/               # AppLogo, UserAvatar, EmptyState, FavoriteStar, PageError, PageNavigation, PageSection, Skeletons, TypeIcon, UpgradeGate
│   ├── lib/
│   │   ├── db.ts                 # Prisma client singleton
│   │   ├── db/                   # Queries (server-only), always scoped by userId
│   │   │   ├── items.ts
│   │   │   ├── collections.ts
│   │   │   ├── collection-types.ts  # Item types per collection, dominant type
│   │   │   ├── search.ts         # Items for the command palette
│   │   │   ├── billing.ts        # Stripe customer, subscription and plan of a user
│   │   │   ├── usage-limits.ts   # Free plan limits: canAddItem(), canAddCollection()
│   │   │   └── user.ts           # getCurrentUserId(), profile details, editor preferences
│   │   ├── email.ts              # Resend client + transactional emails
│   │   ├── auth-tokens.ts        # Shared link-token helpers (hash, APP_URL, reset prefix)
│   │   ├── email-verification.ts # Verification tokens (hashed, 24h) + verify
│   │   ├── password-reset.ts     # Password reset tokens (hashed, 1h) + reset
│   │   ├── r2.ts                 # R2 S3 client: presigned uploads, read, delete
│   │   ├── file-types.ts         # Allowed extensions, MIME types and sizes per type
│   │   ├── file-keys.ts          # R2 keys: `<userId>/<random>.<ext>`
│   │   ├── content-disposition.ts # Download header with the original file name
│   │   ├── openai.ts             # OpenAI client + prompt helpers
│   │   ├── stripe.ts             # Stripe client, price IDs, webhook signature check
│   │   ├── billing.ts            # Checkout, customer portal, webhook events, subscription sync (the only code that changes isPro)
│   │   ├── plan.ts               # ENFORCE_PLAN_LIMITS gate + FREE_LIMITS
│   │   ├── rate-limit.ts         # Upstash rate limits per IP and per account
│   │   ├── item-types.ts         # System type constants (name, slug, icon, color)
│   │   ├── validations/          # Zod schemas
│   │   │   ├── auth.ts           # Sign-in + registration schemas
│   │   │   ├── items.ts          # Item ID, create + update schemas
│   │   │   ├── collections.ts    # Collection ID, create + update schemas
│   │   │   ├── editor-preferences.ts # Schema + reading the saved JSON
│   │   │   ├── billing.ts        # Billing period (monthly, yearly)
│   │   │   └── uploads.ts        # Upload request + file name schemas
│   │   ├── search.ts             # Search, ranking and highlights for the command palette (client)
│   │   ├── favorites.ts          # Sort options of the favorites page
│   │   ├── fuzzy-match.ts        # Fuzzy match of a word: score + matched letters
│   │   ├── pagination.ts         # Page sizes, page number from the URL, loading one page
│   │   ├── tags.ts               # Comma-separated text ↔ tag list
│   │   ├── editor-preferences.ts # Code editor options, defaults and themes
│   │   ├── code-language.ts      # Language name → editor language for highlighting
│   │   └── utils.ts              # cn() and small helpers
│   ├── hooks/                    # Client hooks
│   ├── types/                    # Shared TS types
│   ├── generated/prisma/         # Prisma client output (gitignored)
│   ├── auth.config.ts            # Edge-compatible Auth.js config (providers only)
│   ├── auth.ts                   # Full Auth.js instance (Prisma adapter, JWT sessions, callbacks)
│   └── proxy.ts                  # Next.js 16 request proxy (auth route protection)
├── .env.example
├── components.json               # shadcn/ui config
├── next.config.ts
├── package.json
├── tsconfig.json
└── vitest.config.mts             # Unit tests (server actions and utilities)
```

**Placement rules**

- Reads → `src/lib/db/*` (server-only). Mutations → `src/actions/*` (Server Actions), which handle auth, validation and the result. Simple writes can stay in the action; writes that return the same data as a read go in `src/lib/db/*`. External-facing endpoints (auth, uploads, webhooks, AI streaming, export) → `src/app/api/*`.
- Unit tests sit next to the file they cover (`src/actions/*.test.ts`, `src/lib/**/*.test.ts`) and are not listed in the tree above.
- Do not edit `src/components/ui/*` by hand beyond small tweaks; add via the shadcn CLI.
- Type colors/icons come from `src/lib/item-types.ts` — never hardcode them in components.

---

## 5. Features

### 5.1 Items & Item Types

Every item has one type. System types are seeded, fixed and cannot be edited or deleted. Custom user types are a later Pro feature (schema already supports them).

| Type    | Slug / URL        | Content kind | Lucide icon  | Color             | Plan |
| ------- | ----------------- | ------------ | ------------ | ----------------- | ---- |
| snippet | `/items/snippets` | TEXT         | `Code`       | `#3b82f6` blue    | Free |
| prompt  | `/items/prompts`  | TEXT         | `Sparkles`   | `#8b5cf6` purple  | Free |
| command | `/items/commands` | TEXT         | `Terminal`   | `#f97316` orange  | Free |
| note    | `/items/notes`    | TEXT         | `StickyNote` | `#fde047` yellow  | Free |
| link    | `/items/links`    | URL          | `Link`       | `#10b981` emerald | Free |
| file    | `/items/files`    | FILE         | `File`       | `#6b7280` gray    | Pro  |
| image   | `/items/images`   | FILE         | `Image`      | `#ec4899` pink    | Pro  |

- Items are viewed and edited in a **drawer**, not a separate page. Use a search param (`?item=<id>`) so drawers are deep-linkable.
- Items are created in a **dialog**, opened with the "New Item" button in the top bar or the button on a type's page ("New Snippet"), which selects that type.
- Snippets and commands use a code editor (Monaco) with syntax highlighting and an optional `language`, for both viewing and editing. Prompts and notes use a Markdown editor with Write and Preview tabs (GitHub Flavored Markdown, single line breaks are kept, raw HTML is not rendered); viewing shows only the preview.
- Files and images are uploaded when the item is created and can't be replaced later. Images (PNG, JPG, GIF, WebP, SVG) up to 5 MB, files (PDF, TXT, MD, JSON, YAML, XML, CSV, TOML, INI) up to 10 MB; the rules are in `src/lib/file-types.ts`.
- File items show an icon for the file's extension (`src/components/items/FileIcons.tsx`, generic file icon if unknown) on their cards, in the drawer and in the upload form. Their cards also show the file size and a download button.
- Cards of items with text or a URL have a copy button, which copies the same text as Copy in the drawer. The text is loaded on click, because the lists don't include content.
- The Images page shows a gallery of 16:9 thumbnail cards (3 per row from 1280px) instead of the regular item cards; images on the dashboard keep the regular card.

### 5.2 Collections

- Created in a **dialog** with a name and an optional description, opened with the "New Collection" button in the top bar.
- The name and description can be edited in a dialog, and a collection can be deleted after a confirmation. Deleting a collection never deletes its items.
- These actions are buttons on the collection's page and in the 3-dots menu on collection cards.
- Hold items of any type. Items can be in **many** collections (join table `ItemCollection`).
- Users can add/remove an item to/from multiple collections and see which collections an item belongs to. They are chosen in the "Collections" field of the New Item dialog and the drawer's edit mode.
- Collection card left border color = the type it contains most of; empty collections use `defaultTypeId`.

### 5.3 Search

- Command palette (shadcn `command`, `cmdk`), opened with ⌘K / Ctrl+K or the search field in the top bar. Not available while a form or confirmation dialog is open.
- Fuzzy search in the browser over data the `(app)` layout loads in advance: items by title, tags and type, collections by name. Every word of the query must match, and the matching letters are shown in bold.
- Pro (`canUsePro`): also the first 200 characters of the content, or the URL for links. Without it, the content is never sent to the browser.
- Later: `/search` page with full content search for Pro (start with Postgres full-text search).

### 5.4 Authentication

- Email/password (hashed with bcryptjs, 12 rounds) and GitHub OAuth via Auth.js v5 + Prisma adapter, JWT sessions.
- Registration via `POST /api/auth/register`; sign-in via the Credentials provider (placeholder in `auth.config.ts`, real bcrypt check in `auth.ts`).
- Email/password users must verify their email (link sent with Resend, valid 24 hours) before credentials sign-in works; GitHub users are not affected. Gated by `EMAIL_VERIFICATION_ENABLED` (`"true"` in production); when off (the default, for development) no email is sent and new accounts are marked verified at registration.
- Forgot password: `/forgot-password` emails a reset link (valid 1 hour, one use) to email/password accounts, with the same message for unknown or OAuth-only emails; `/reset-password` sets the new password and marks the email verified. Reset tokens share `VerificationToken` with a `password-reset:` identifier prefix.
- Changing or resetting the password ends all of the user's sessions: it increments `User.sessionVersion`, which the `jwt` callback in `src/auth.ts` compares with the version stored in the session token. Sessions of deleted users are rejected too.
- Rate limits (`src/lib/rate-limit.ts`, sliding window) are counted separately per IP and per account; reaching either one denies the request. API routes return 429 with `Retry-After`, Server Actions return the error, and the UI shows a toast. If Upstash is not configured or unreachable, requests are allowed.

  | Action              | Per IP      | Per account          |
  | ------------------- | ----------- | -------------------- |
  | Sign-in             | 20 / 15 min | 5 / 15 min (email)   |
  | Register            | 3 / 1 hour  | -                    |
  | Forgot password     | 3 / 1 hour  | 3 / 1 hour (email)   |
  | Reset password      | 5 / 15 min  | -                    |
  | Resend verification | 10 / 15 min | 3 / 15 min (email)   |
  | Change password     | -           | 5 / 15 min (user ID) |

### 5.5 Other features

- Favorites (items and collections), pin items to top, recently used (`lastUsedAt`). Items are favorited with the star on their card or in the drawer, collections on their page or in the card's 3-dots menu. This doesn't change `updatedAt`, so the order of the lists stays the same. Items are pinned with the Pin button in the drawer (this doesn't change `updatedAt` either): pinned items come first on the type and collection pages and have their own section on the dashboard. The star in the top bar opens `/favorites`, a compact list of all favorite items and collections, each with its own sort order (newest, oldest, name, and type for items)
- Import code from a file into a snippet
- File/image upload (Pro)
- Export as JSON / ZIP (Pro)
- Light and dark mode, defaulting to the system preference; manual choice (light / dark / system) on the settings page, saved in the browser
- Code editor preferences on the settings page: theme, font size, tab size, word wrap and minimap; every change is saved to the account right away. The tab size applies to new code and tab characters, code indented with spaces keeps its indentation

### 5.6 AI features (Pro only, `gpt-5-nano`)

| Action           | Endpoint           | Purpose                                           |
| ---------------- | ------------------ | ------------------------------------------------- |
| Auto-tag         | `/api/ai/tag`      | Suggest tags from title + content (user confirms) |
| Summary          | `/api/ai/summary`  | Short summary of notes, prompts, files            |
| Explain code     | `/api/ai/explain`  | Plain-English explanation of snippet/command      |
| Prompt optimizer | `/api/ai/optimize` | Rewrite a prompt for clarity                      |

---

## 6. Prisma Schema

Draft of `prisma/schema.prisma`. Generator/datasource syntax must match current Prisma 7 docs (datasource URL lives in `prisma.config.ts`; Neon via driver adapter).

```prisma
generator client {
  provider = "prisma-client"
  output   = "../src/generated/prisma"
}

datasource db {
  provider = "postgresql"
}

enum ContentType {
  TEXT
  URL
  FILE
}

// ── Auth (Auth.js Prisma adapter) ─────────────────────────

model User {
  id            String    @id @default(cuid())
  name          String?
  email         String?   @unique
  emailVerified DateTime?
  image         String?
  password      String?   // hashed; null for OAuth-only users

  sessionVersion Int @default(0) // incremented to end all existing sessions

  isPro                Boolean @default(false)
  stripeCustomerId     String? @unique
  stripeSubscriptionId String? @unique

  editorPreferences Json? // null until the user changes one (src/lib/editor-preferences.ts)

  accounts    Account[]
  sessions    Session[]
  items       Item[]
  itemTypes   ItemType[]
  collections Collection[]
  tags        Tag[]

  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
}

model Account {
  userId            String
  type              String
  provider          String
  providerAccountId String
  refresh_token     String?
  access_token      String?
  expires_at        Int?
  token_type        String?
  scope             String?
  id_token          String?
  session_state     String?

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  @@id([provider, providerAccountId])
  @@index([userId])
}

model Session {
  sessionToken String   @unique
  userId       String
  expires      DateTime

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  @@index([userId])
}

model VerificationToken {
  identifier String
  token      String
  expires    DateTime

  @@id([identifier, token])
}

// ── Domain ───────────────────────────────────────────────

model ItemType {
  id       String  @id @default(cuid())
  name     String  // "snippet"
  slug     String  // "snippets" → /items/snippets
  icon     String  // Lucide icon name
  color    String  // hex
  isSystem Boolean @default(false)

  userId String? // null for system types
  user   User?   @relation(fields: [userId], references: [id], onDelete: Cascade)

  items              Item[]
  defaultCollections Collection[] @relation("CollectionDefaultType")

  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  @@unique([userId, slug])
  @@index([userId])
}

model Item {
  id          String      @id @default(cuid())
  title       String
  description String?
  contentType ContentType

  content  String? @db.Text // TEXT
  language String?          // TEXT (code)
  url      String?          // URL
  fileUrl  String?          // FILE: R2 key/URL
  fileName String?          // FILE
  fileSize Int?             // FILE: bytes

  isFavorite Boolean   @default(false)
  isPinned   Boolean   @default(false)
  lastUsedAt DateTime?

  userId String
  user   User   @relation(fields: [userId], references: [id], onDelete: Cascade)

  itemTypeId String
  itemType   ItemType @relation(fields: [itemTypeId], references: [id])

  tags        Tag[]
  collections ItemCollection[]

  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  @@index([userId])
  @@index([userId, itemTypeId])
  @@index([userId, isPinned])
  @@index([userId, lastUsedAt])
  @@index([itemTypeId])
}

model Collection {
  id          String  @id @default(cuid())
  name        String
  description String?
  isFavorite  Boolean @default(false)

  defaultTypeId String?
  defaultType   ItemType? @relation("CollectionDefaultType", fields: [defaultTypeId], references: [id], onDelete: SetNull)

  userId String
  user   User   @relation(fields: [userId], references: [id], onDelete: Cascade)

  items ItemCollection[]

  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  @@index([userId])
  @@index([defaultTypeId])
}

model ItemCollection {
  itemId       String
  collectionId String
  addedAt      DateTime @default(now())

  item       Item       @relation(fields: [itemId], references: [id], onDelete: Cascade)
  collection Collection @relation(fields: [collectionId], references: [id], onDelete: Cascade)

  @@id([itemId, collectionId])
  @@index([collectionId])
}

model Tag {
  id   String @id @default(cuid())
  name String

  userId String
  user   User   @relation(fields: [userId], references: [id], onDelete: Cascade)

  items Item[]

  createdAt DateTime @default(now())

  @@unique([userId, name])
}
```

**Content rules by `contentType`**

- `TEXT` → `content` required; `url`, `file*` null.
- `URL` → `url` required; `content` optional (notes).
- `FILE` → `fileUrl`, `fileName`, `fileSize` required; `content` null.

**System type seed** (`src/lib/item-types.ts`, used by `prisma/seed.ts` with `isSystem: true, userId: null`):

```ts
export const SYSTEM_ITEM_TYPES = [
  {
    name: "snippet",
    slug: "snippets",
    icon: "Code",
    color: "#3b82f6",
    contentType: "TEXT",
    pro: false,
  },
  {
    name: "prompt",
    slug: "prompts",
    icon: "Sparkles",
    color: "#8b5cf6",
    contentType: "TEXT",
    pro: false,
  },
  {
    name: "command",
    slug: "commands",
    icon: "Terminal",
    color: "#f97316",
    contentType: "TEXT",
    pro: false,
  },
  {
    name: "note",
    slug: "notes",
    icon: "StickyNote",
    color: "#fde047",
    contentType: "TEXT",
    pro: false,
  },
  {
    name: "link",
    slug: "links",
    icon: "Link",
    color: "#10b981",
    contentType: "URL",
    pro: false,
  },
  {
    name: "file",
    slug: "files",
    icon: "File",
    color: "#6b7280",
    contentType: "FILE",
    pro: true,
  },
  {
    name: "image",
    slug: "images",
    icon: "Image",
    color: "#ec4899",
    contentType: "FILE",
    pro: true,
  },
] as const;
```

---

## 7. Routes

| Route                               | Purpose                               |
| ----------------------------------- | ------------------------------------- |
| `/`                                 | Landing page                          |
| `/pricing`                          | Plans                                 |
| `/sign-in`, `/register`             | Auth                                  |
| `/forgot-password`, `/reset-password` | Password reset                      |
| `/dashboard`                        | Collection grid + pinned/recent items |
| `/items/[type]`                     | Items of one type (`[type]` = slug)   |
| `/collections`, `/collections/[id]` | Collections list / detail             |
| `/favorites`                        | Favorited items and collections       |
| `/search?q=`                        | Search results                        |
| `/profile`                          | Profile, usage, export                |
| `/settings`                         | Theme, editor preferences, billing, change password, delete account |
| `?item=<id>`                        | Opens the item drawer on any app page |

---

## 8. Monetization

| Capability                           | Free                               | Pro ($8/mo or $72/yr) |
| ------------------------------------ | ---------------------------------- | --------------------- |
| Items                                | 50                                 | Unlimited             |
| Collections                          | 3                                  | Unlimited             |
| Types                                | All system types except file/image | All                   |
| File & image uploads                 | —                                  | ✓                     |
| Custom types                         | —                                  | ✓ (later)             |
| Search                               | Basic                              | Full content          |
| AI (tag, summary, explain, optimize) | —                                  | ✓                     |
| Export JSON/ZIP                      | —                                  | ✓                     |
| Priority support                     | —                                  | ✓                     |

**During development, every user gets everything.** Build the plumbing, but gate enforcement behind one flag:

```ts
// src/lib/plan.ts
export const ENFORCE_PLAN_LIMITS = process.env.ENFORCE_PLAN_LIMITS === "true";

export const FREE_LIMITS = { items: 50, collections: 3 } as const;

export function canUsePro(user: { isPro: boolean }) {
  return !ENFORCE_PLAN_LIMITS || user.isPro;
}
```

All limit checks happen **server-side** through `src/lib/plan.ts`.

**Downgrading from Pro:** nothing is deleted or locked. A user above the Free limits keeps all items and collections, including files and images, and can still open, edit and delete them. Only creating is blocked: new items and collections until the user is below the limit again, and new files and images as for every Free user.

---

## 9. UI / UX

**Style:** modern, minimal, developer-focused (references: Notion, Linear, Raycast). Light and dark mode, following the system preference unless the user chooses one in the settings. Clean typography, generous whitespace, subtle borders/shadows. Code is shown and edited in Monaco Editor, with a light and a dark theme that follow the app's theme unless the user chooses an editor theme (VS, GitHub or Solarized, light or dark) in the settings.

**Screenshots:** refer to the screenshots below as a base for the dashboard UI. It does not have to be an exact. Use it as a refernce.

- @context/screenshots/dashboard-ui-main.png
- @context/screenshots/dashboard-ui-drawer.png

**Layout**

```
┌──────────────┬───────────────────────────────────────┬──────────┐
│ Sidebar      │ Main                                  │ Drawer   │
│ (collapsible)│ Collection cards (border = main type) │ (item    │
│ • Types      │ Item cards (border = type color)      │  view /  │
│ • Latest     │                                       │  edit)   │
│   collections│                                       │          │
└──────────────┴───────────────────────────────────────┴──────────┘
```

- Sidebar: item type links + latest collections. On mobile it becomes a drawer (shadcn `Sheet`).
- Desktop-first, mobile-usable.
- `/items/[type]`, `/collections` and `/collections/[id]` show 24 cards per page (`?page=<n>`), with numbered page links at the bottom. The page size must be a multiple of 6, because the grids show 1, 2 or 3 cards per row.
- Micro-interactions: smooth transitions, card hover states, toasts (Sonner) for every mutation, loading skeletons for every async view.

---

## 10. Coding Conventions

- TypeScript strict; no `any` without a comment explaining why.
- Server Components by default; add `"use client"` only for interactivity.
- Validate every Server Action / Route Handler input with Zod.
- **Every** Prisma query on user data filters by the session `userId`.
- Use `ItemType` constants from `src/lib/item-types.ts` for colors/icons.
- Use shadcn/ui primitives before writing custom components.
- Use `cn()` for conditional class names.
- Return typed results from actions (`{ success: true, data } | { success: false, error }`) and surface errors with toasts.

---

## 11. Database Rules

> 🚨 **NEVER run `prisma db push` and never modify the database structure directly.**
> All schema changes go through migrations: created and applied in dev, then deployed to prod.

```bash
npx prisma migrate dev --name <descriptive_name>   # dev: create + apply
npx prisma migrate deploy                          # prod: apply pending
npx prisma generate                                # regenerate client
npx prisma db seed                                 # seed system types
```

- Never edit an already-applied migration file.
- Never run `prisma migrate reset` without explicit permission (it wipes data).

---

## 12. Environment Variables

```bash
# .env.example
DATABASE_URL=
DIRECT_URL=
AUTH_SECRET=
AUTH_GITHUB_ID=
AUTH_GITHUB_SECRET=
APP_URL=
RESEND_API_KEY=
EMAIL_FROM=
EMAIL_VERIFICATION_ENABLED=false
UPSTASH_REDIS_REST_URL=
UPSTASH_REDIS_REST_TOKEN=
R2_ACCOUNT_ID=
R2_ACCESS_KEY_ID=
R2_SECRET_ACCESS_KEY=
R2_BUCKET_NAME=
OPENAI_API_KEY=
STRIPE_SECRET_KEY=
STRIPE_WEBHOOK_SECRET=
STRIPE_PRICE_MONTHLY=
STRIPE_PRICE_YEARLY=
ENFORCE_PLAN_LIMITS=false
```

Never commit `.env`. Never log secrets.

---

## 13. Open Decisions

Do not guess these — ask first.

1. Exact scope of Free "basic search" vs Pro search.
2. Per-user storage quota.
3. Custom user types — timing and UI.

---

## 14. Reference Docs

- Next.js: https://nextjs.org/docs · Upgrade to v16: https://nextjs.org/docs/app/guides/upgrading/version-16
- React: https://react.dev
- Prisma: https://www.prisma.io/docs · Migrate: https://www.prisma.io/docs/orm/prisma-migrate · Neon: https://www.prisma.io/docs/orm/overview/databases/neon
- Neon: https://neon.com/docs
- Auth.js: https://authjs.dev · Prisma adapter: https://authjs.dev/getting-started/adapters/prisma
- Cloudflare R2: https://developers.cloudflare.com/r2/ · Presigned URLs: https://developers.cloudflare.com/r2/api/s3/presigned-urls/
- OpenAI: https://platform.openai.com/docs
- Stripe subscriptions: https://docs.stripe.com/billing/subscriptions/overview
- Tailwind CSS v4: https://tailwindcss.com/docs
- shadcn/ui: https://ui.shadcn.com
- Lucide icons: https://lucide.dev/icons
- Monaco Editor: https://microsoft.github.io/monaco-editor/
- Zod: https://zod.dev
