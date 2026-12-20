// Read-only database check: connection, row counts, seeded system types and
// the demo user's collections and items.
// Run with: npm run db:test
import "dotenv/config";

import { PrismaNeon } from "@prisma/adapter-neon";

import { PrismaClient } from "../src/generated/prisma/client";

function getConnectionString(): string {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL is not set (check your .env file)");
  }
  return url;
}

const connectionString = getConnectionString();

const prisma = new PrismaClient({
  adapter: new PrismaNeon({ connectionString }),
});

const DEMO_EMAIL = "demo@devstash.io";

async function checkConnection() {
  const [{ version }] = await prisma.$queryRaw<{ version: string }[]>`
    SELECT version()
  `;
  const host = new URL(connectionString).hostname;
  console.log(`✔ Connected to ${host}`);
  console.log(`  ${version.split(",")[0]}`);
}

async function printRowCounts() {
  const [User, ItemType, Item, Collection, Tag] = await Promise.all([
    prisma.user.count(),
    prisma.itemType.count(),
    prisma.item.count(),
    prisma.collection.count(),
    prisma.tag.count(),
  ]);
  const counts = { User, ItemType, Item, Collection, Tag };
  console.log("\nRow counts:");
  console.table(counts);
}

async function printSystemItemTypes() {
  const types = await prisma.itemType.findMany({
    where: { isSystem: true, userId: null },
    select: { name: true, slug: true, icon: true, color: true },
    orderBy: { createdAt: "asc" },
  });

  if (types.length === 0) {
    console.log("\n✘ No system item types found. Run: npx prisma db seed");
    process.exitCode = 1;
    return;
  }

  console.log(`\nSystem item types (${types.length}):`);
  console.table(types);
}

async function findDemoUser() {
  const user = await prisma.user.findUnique({
    where: { email: DEMO_EMAIL },
    select: {
      id: true,
      name: true,
      email: true,
      isPro: true,
      emailVerified: true,
      password: true,
    },
  });

  if (!user) {
    console.log(
      `\n✘ Demo user ${DEMO_EMAIL} not found. Run: npx prisma db seed`,
    );
    process.exitCode = 1;
    return null;
  }

  const { password, ...profile } = user;
  console.log("\nDemo user:");
  console.table([{ ...profile, hasPassword: Boolean(password) }]);
  return user.id;
}

async function printDemoCollections(userId: string) {
  const collections = await prisma.collection.findMany({
    where: { userId },
    orderBy: { createdAt: "asc" },
    select: {
      name: true,
      isFavorite: true,
      defaultType: { select: { name: true } },
      items: {
        orderBy: { addedAt: "asc" },
        select: {
          item: {
            select: {
              title: true,
              contentType: true,
              language: true,
              url: true,
              isFavorite: true,
              isPinned: true,
              lastUsedAt: true,
              itemType: { select: { name: true } },
              tags: { select: { name: true }, orderBy: { name: "asc" } },
            },
          },
        },
      },
    },
  });

  console.log(`\nDemo collections (${collections.length}):`);
  for (const collection of collections) {
    const favorite = collection.isFavorite ? " ★ " : "";
    console.log(
      `\n${collection.name}${favorite} — default type: ${collection.defaultType?.name ?? "none"}, ${collection.items.length} items`,
    );
    console.table(
      collection.items.map(({ item }) => ({
        type: item.itemType.name,
        title: item.title,
        detail: item.url ?? item.language ?? item.contentType,
        favorite: item.isFavorite,
        pinned: item.isPinned,
        lastUsed: item.lastUsedAt?.toISOString().slice(0, 16) ?? "",
        tags: item.tags.map((tag) => tag.name).join(", "),
      })),
    );
  }
}

async function main() {
  await checkConnection();
  await printRowCounts();
  await printSystemItemTypes();

  const demoUserId = await findDemoUser();
  if (demoUserId) await printDemoCollections(demoUserId);
}

main()
  .catch((error: unknown) => {
    console.error("✘ Database test failed:", error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
