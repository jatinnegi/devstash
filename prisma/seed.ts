import "dotenv/config";

import { PrismaNeon } from "@prisma/adapter-neon";
import bcrypt from "bcryptjs";

import { PrismaClient } from "../src/generated/prisma/client";
import { SYSTEM_ITEM_TYPES } from "../src/lib/item-types";

// src/lib/db.ts is server-only (Next.js), so the seed creates its own client.
const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("DATABASE_URL is not set");
}

const prisma = new PrismaClient({
  adapter: new PrismaNeon({ connectionString }),
});

// ── Demo data (context/features/seed-spec.md) ────────────────

type SeedTypeName = "snippet" | "prompt" | "command" | "link";

interface SeedItem {
  title: string;
  description: string;
  type: SeedTypeName;
  content?: string;
  language?: string;
  url?: string;
  tags: string[];
  isFavorite?: boolean;
  isPinned?: boolean;
  // Hours before the seed ran; leave out for items never used.
  lastUsedHoursAgo?: number;
}

interface SeedCollection {
  name: string;
  description: string;
  defaultType: SeedTypeName;
  isFavorite?: boolean;
  items: SeedItem[];
}

const DEMO_USER = {
  email: "demo@devstash.io",
  name: "Demo User",
  password: "12345678",
} as const;

const BCRYPT_ROUNDS = 12;

const REACT_PATTERNS: SeedCollection = {
  name: "React Patterns",
  description: "Reusable React patterns and hooks",
  defaultType: "snippet",
  isFavorite: true,
  items: [
    {
      title: "useDebounce and useLocalStorage hooks",
      description: "Debounce a changing value and persist state to localStorage",
      type: "snippet",
      language: "typescript",
      tags: ["react", "hooks"],
      isFavorite: true,
      isPinned: true,
      lastUsedHoursAgo: 2,
      content: `import { useEffect, useState } from "react";

export function useDebounce<T>(value: T, delay = 300): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debounced;
}

export function useLocalStorage<T>(key: string, initialValue: T) {
  const [value, setValue] = useState<T>(() => {
    if (typeof window === "undefined") return initialValue;
    const stored = window.localStorage.getItem(key);
    return stored ? (JSON.parse(stored) as T) : initialValue;
  });

  useEffect(() => {
    window.localStorage.setItem(key, JSON.stringify(value));
  }, [key, value]);

  return [value, setValue] as const;
}`,
    },
    {
      title: "Context provider and compound components",
      description: "Typed context with a guard hook, used by compound Tabs components",
      type: "snippet",
      language: "typescript",
      tags: ["react", "patterns", "context"],
      lastUsedHoursAgo: 26,
      content: `import { createContext, useContext, useState, type ReactNode } from "react";

interface TabsContextValue {
  active: string;
  setActive: (value: string) => void;
}

const TabsContext = createContext<TabsContextValue | null>(null);

function useTabs() {
  const context = useContext(TabsContext);
  if (!context) throw new Error("Tabs components must be used inside <Tabs>");
  return context;
}

export function Tabs({ defaultValue, children }: { defaultValue: string; children: ReactNode }) {
  const [active, setActive] = useState(defaultValue);
  return <TabsContext.Provider value={{ active, setActive }}>{children}</TabsContext.Provider>;
}

Tabs.Trigger = function TabsTrigger({ value, children }: { value: string; children: ReactNode }) {
  const { active, setActive } = useTabs();
  return (
    <button aria-selected={active === value} onClick={() => setActive(value)}>
      {children}
    </button>
  );
};

Tabs.Panel = function TabsPanel({ value, children }: { value: string; children: ReactNode }) {
  const { active } = useTabs();
  return active === value ? <div>{children}</div> : null;
};`,
    },
    {
      title: "Small utility functions",
      description: "cn() class merging, sleep and a typed groupBy",
      type: "snippet",
      language: "typescript",
      tags: ["typescript", "utils"],
      lastUsedHoursAgo: 72,
      content: `import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export function groupBy<T, K extends PropertyKey>(items: T[], getKey: (item: T) => K) {
  return items.reduce(
    (groups, item) => {
      (groups[getKey(item)] ??= []).push(item);
      return groups;
    },
    {} as Record<K, T[]>,
  );
}`,
    },
  ],
};

const AI_WORKFLOWS: SeedCollection = {
  name: "AI Workflows",
  description: "AI prompts and workflow automations",
  defaultType: "prompt",
  isFavorite: true,
  items: [
    {
      title: "Code review prompt",
      description: "Thorough review focused on bugs, security and readability",
      type: "prompt",
      tags: ["ai", "code-review"],
      isFavorite: true,
      isPinned: true,
      lastUsedHoursAgo: 5,
      content: `You are a senior engineer reviewing a pull request.

Review the code below and report, in order of severity:
1. Bugs and incorrect behavior, with the input that triggers them
2. Security issues (injection, auth gaps, leaked secrets)
3. Performance problems that matter at realistic scale
4. Readability and naming, only where it would confuse a new reader

For each finding, quote the line, explain the problem in one or two sentences and suggest a fix. Skip style nits that a linter would catch. If the code looks correct, say so.

Code:
{{code}}`,
    },
    {
      title: "Documentation generator",
      description: "Write README-style docs for a module from its source",
      type: "prompt",
      tags: ["ai", "docs"],
      lastUsedHoursAgo: 48,
      content: `Write documentation for the module below, for developers who will use it but have not read its source.

Include:
- A one-paragraph summary of what it does and when to use it
- Installation or import instructions
- Each exported function or component: purpose, parameters, return value and a short example
- Known limitations or gotchas

Use Markdown with headings and fenced code blocks. Do not document private helpers.

Source:
{{code}}`,
    },
    {
      title: "Refactoring assistant",
      description: "Refactor for clarity without changing behavior",
      type: "prompt",
      tags: ["ai", "refactoring"],
      lastUsedHoursAgo: 120,
      content: `Refactor the code below to make it easier to read and maintain. Behavior must stay exactly the same.

Rules:
- Keep the public API (exported names and signatures) unchanged
- Prefer small, well-named functions over comments
- Remove duplication and dead code
- Do not add dependencies

Return the refactored code, then a short list of the changes you made and why. Point out anything that looks like a bug, but do not fix it.

Code:
{{code}}`,
    },
  ],
};

const DEVOPS: SeedCollection = {
  name: "DevOps",
  description: "Infrastructure and deployment resources",
  defaultType: "link",
  items: [
    {
      title: "GitHub Actions CI for Next.js",
      description: "Install, lint and build on every push and pull request",
      type: "snippet",
      language: "yaml",
      tags: ["ci", "github-actions"],
      lastUsedHoursAgo: 30,
      content: `name: CI

on:
  push:
    branches: [main]
  pull_request:

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: npm
      - run: npm ci
      - run: npm run lint
      - run: npm run build`,
    },
    {
      title: "Deploy with migrations",
      description: "Apply pending Prisma migrations, then build and restart the app",
      type: "command",
      language: "bash",
      tags: ["deploy", "prisma"],
      isPinned: true,
      lastUsedHoursAgo: 8,
      content:
        "git pull --ff-only && npm ci && npx prisma migrate deploy && npm run build && pm2 reload devstash",
    },
    {
      title: "Docker documentation",
      description: "Official Docker guides and reference",
      type: "link",
      url: "https://docs.docker.com/",
      tags: ["docker", "docs"],
    },
    {
      title: "GitHub Actions documentation",
      description: "Workflow syntax, runners and deployment guides",
      type: "link",
      url: "https://docs.github.com/en/actions",
      tags: ["ci", "github-actions", "docs"],
    },
  ],
};

const TERMINAL_COMMANDS: SeedCollection = {
  name: "Terminal Commands",
  description: "Useful shell commands for everyday development",
  defaultType: "command",
  items: [
    {
      title: "Undo the last commit, keep changes",
      description: "Move HEAD back one commit and leave the changes staged",
      type: "command",
      language: "bash",
      tags: ["git"],
      isFavorite: true,
      lastUsedHoursAgo: 12,
      content: "git reset --soft HEAD~1",
    },
    {
      title: "Remove unused Docker data",
      description: "Delete stopped containers, unused networks, images and build cache",
      type: "command",
      language: "bash",
      tags: ["docker", "cleanup"],
      lastUsedHoursAgo: 96,
      content: "docker system prune -a --volumes",
    },
    {
      title: "Kill the process on a port",
      description: "Free a port held by a stuck dev server",
      type: "command",
      language: "bash",
      tags: ["process", "macos", "linux"],
      lastUsedHoursAgo: 4,
      content: "lsof -ti tcp:3000 | xargs kill -9",
    },
    {
      title: "List outdated npm packages",
      description: "Show current, wanted and latest versions of dependencies",
      type: "command",
      language: "bash",
      tags: ["npm"],
      content: "npm outdated --long",
    },
  ],
};

const DESIGN_RESOURCES: SeedCollection = {
  name: "Design Resources",
  description: "UI/UX resources and references",
  defaultType: "link",
  items: [
    {
      title: "Tailwind CSS documentation",
      description: "Utility classes and v4 theme configuration",
      type: "link",
      url: "https://tailwindcss.com/docs",
      tags: ["css", "tailwind"],
      isFavorite: true,
      lastUsedHoursAgo: 1,
    },
    {
      title: "shadcn/ui",
      description: "Accessible components you copy into your project",
      type: "link",
      url: "https://ui.shadcn.com/",
      tags: ["components", "react"],
    },
    {
      title: "Material Design 3",
      description: "Google's design system: guidelines, tokens and components",
      type: "link",
      url: "https://m3.material.io/",
      tags: ["design-system"],
    },
    {
      title: "Lucide icons",
      description: "Open source icon library used by DevStash",
      type: "link",
      url: "https://lucide.dev/icons",
      tags: ["icons"],
    },
  ],
};

const DEMO_COLLECTIONS: SeedCollection[] = [
  REACT_PATTERNS,
  AI_WORKFLOWS,
  DEVOPS,
  TERMINAL_COMMANDS,
  DESIGN_RESOURCES,
];

// ── Seeding ──────────────────────────────────────────────────

type TypeIds = Map<string, string>;

// Idempotent: @@unique([userId, slug]) does not dedupe rows where userId is
// null (Postgres treats nulls as distinct), so match system types by slug.
async function seedSystemItemTypes(): Promise<TypeIds> {
  const typeIds: TypeIds = new Map();

  for (const { name, slug, icon, color } of SYSTEM_ITEM_TYPES) {
    const data = { name, slug, icon, color, isSystem: true };
    const existing = await prisma.itemType.findFirst({
      where: { userId: null, slug },
      select: { id: true },
    });

    const { id } = existing
      ? await prisma.itemType.update({ where: { id: existing.id }, data })
      : await prisma.itemType.create({ data });
    typeIds.set(name, id);
  }

  console.log(`Seeded ${SYSTEM_ITEM_TYPES.length} system item types`);
  return typeIds;
}

async function seedDemoUser(): Promise<string> {
  const password = await bcrypt.hash(DEMO_USER.password, BCRYPT_ROUNDS);
  const data = {
    name: DEMO_USER.name,
    password,
    isPro: false,
    emailVerified: new Date(),
  };

  const { id } = await prisma.user.upsert({
    where: { email: DEMO_USER.email },
    update: data,
    create: { email: DEMO_USER.email, ...data },
  });

  console.log(`Seeded demo user ${DEMO_USER.email}`);
  return id;
}

// Removes earlier demo content so the seed can run again without duplicates.
// ItemCollection rows go with their items and collections (cascade).
async function clearDemoContent(userId: string) {
  await prisma.item.deleteMany({ where: { userId } });
  await prisma.collection.deleteMany({ where: { userId } });
  await prisma.tag.deleteMany({ where: { userId } });
}

function getTypeId(typeIds: TypeIds, name: SeedTypeName): string {
  const id = typeIds.get(name);
  if (!id) throw new Error(`System item type "${name}" was not seeded`);
  return id;
}

async function createItem(
  item: SeedItem,
  userId: string,
  collectionId: string,
  typeIds: TypeIds,
) {
  const isLink = item.type === "link";
  const lastUsedAt =
    item.lastUsedHoursAgo === undefined
      ? null
      : new Date(Date.now() - item.lastUsedHoursAgo * 60 * 60 * 1000);

  await prisma.item.create({
    data: {
      title: item.title,
      description: item.description,
      contentType: isLink ? "URL" : "TEXT",
      content: item.content ?? null,
      language: item.language ?? null,
      url: item.url ?? null,
      isFavorite: item.isFavorite ?? false,
      isPinned: item.isPinned ?? false,
      lastUsedAt,
      userId,
      itemTypeId: getTypeId(typeIds, item.type),
      tags: {
        connectOrCreate: item.tags.map((name) => ({
          where: { userId_name: { userId, name } },
          create: { name, userId },
        })),
      },
      collections: { create: { collectionId } },
    },
  });
}

async function seedCollections(userId: string, typeIds: TypeIds) {
  let itemCount = 0;

  for (const collection of DEMO_COLLECTIONS) {
    const { id: collectionId } = await prisma.collection.create({
      data: {
        name: collection.name,
        description: collection.description,
        isFavorite: collection.isFavorite ?? false,
        defaultTypeId: getTypeId(typeIds, collection.defaultType),
        userId,
      },
    });

    for (const item of collection.items) {
      await createItem(item, userId, collectionId, typeIds);
      itemCount++;
    }
  }

  console.log(
    `Seeded ${DEMO_COLLECTIONS.length} collections with ${itemCount} items`,
  );
}

async function main() {
  const typeIds = await seedSystemItemTypes();
  const userId = await seedDemoUser();
  await clearDemoContent(userId);
  await seedCollections(userId, typeIds);
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
