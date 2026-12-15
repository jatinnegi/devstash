// Read-only database check: connection, row counts and seeded system types.
// Run with: npm run db:test
import "dotenv/config";

import { PrismaNeon } from "@prisma/adapter-neon";

import { PrismaClient } from "../src/generated/prisma/client";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("DATABASE_URL is not set (check your .env file)");
}

const prisma = new PrismaClient({
  adapter: new PrismaNeon({ connectionString }),
});

async function checkConnection() {
  const [{ version }] = await prisma.$queryRaw<{ version: string }[]>`
    SELECT version()
  `;
  const host = new URL(connectionString as string).hostname;
  console.log(`✔ Connected to ${host}`);
  console.log(`  ${version.split(",")[0]}`);
}

async function printRowCounts() {
  const counts = {
    User: await prisma.user.count(),
    ItemType: await prisma.itemType.count(),
    Item: await prisma.item.count(),
    Collection: await prisma.collection.count(),
    Tag: await prisma.tag.count(),
  };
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

async function main() {
  await checkConnection();
  await printRowCounts();
  await printSystemItemTypes();
}

main()
  .catch((error: unknown) => {
    console.error("✘ Database test failed:", error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
