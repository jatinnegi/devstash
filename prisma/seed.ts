import "dotenv/config";

import { PrismaNeon } from "@prisma/adapter-neon";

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

// Idempotent: @@unique([userId, slug]) does not dedupe rows where userId is
// null (Postgres treats nulls as distinct), so match system types by slug.
async function seedSystemItemTypes() {
  for (const { name, slug, icon, color } of SYSTEM_ITEM_TYPES) {
    const data = { name, slug, icon, color, isSystem: true };
    const existing = await prisma.itemType.findFirst({
      where: { userId: null, slug },
      select: { id: true },
    });

    if (existing) {
      await prisma.itemType.update({ where: { id: existing.id }, data });
    } else {
      await prisma.itemType.create({ data });
    }
  }

  console.log(`Seeded ${SYSTEM_ITEM_TYPES.length} system item types`);
}

seedSystemItemTypes()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
