// Deletes every user except the demo user, along with all of their content:
// items, collections, tags, custom item types, accounts, sessions and
// verification tokens. System item types and the demo user's data are kept.
//
// Dry run (lists what would be deleted):  npm run db:delete-users
// Delete for real:                         npm run db:delete-users -- --confirm
import "dotenv/config";

import { PrismaNeon } from "@prisma/adapter-neon";

import { PrismaClient } from "../src/generated/prisma/client";

const DEMO_EMAIL = "demo@devstash.io";
const CONFIRM_FLAG = "--confirm";
// With the Neon adapter the batch runs as an interactive transaction, whose
// default 5s timeout is too short for several deletes plus cascades
// (and a compute that may be waking up).
const TRANSACTION_OPTIONS = { maxWait: 10_000, timeout: 60_000 };

function getConnectionString(): string {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL is not set (check your .env file)");
  }
  return url;
}

const connectionString = getConnectionString();
const prisma = new PrismaClient({ adapter: new PrismaNeon({ connectionString }) });

async function findUsersToDelete() {
  return prisma.user.findMany({
    where: { OR: [{ email: { not: DEMO_EMAIL } }, { email: null }] },
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      email: true,
      name: true,
      createdAt: true,
      _count: { select: { items: true, collections: true, tags: true, itemTypes: true } },
    },
  });
}

async function deleteUsers(userIds: string[]) {
  // Items go first: `Item.itemType` has no cascade, so a user's custom types
  // can't be removed while their items still point at them.
  const [items, , tokens, users] = await prisma.$transaction([
    prisma.item.deleteMany({ where: { userId: { in: userIds } } }),
    prisma.itemType.deleteMany({ where: { userId: { in: userIds } } }),
    // Tokens are keyed by email, not by user, so they don't cascade.
    prisma.verificationToken.deleteMany({ where: { identifier: { not: DEMO_EMAIL } } }),
    // Cascades to collections, tags, accounts and sessions.
    prisma.user.deleteMany({ where: { id: { in: userIds } } }),
  ], TRANSACTION_OPTIONS);
  return { users: users.count, items: items.count, verificationTokens: tokens.count };
}

async function main() {
  const confirmed = process.argv.includes(CONFIRM_FLAG);
  console.log(`Database: ${new URL(connectionString).hostname}`);

  const demoUser = await prisma.user.findUnique({
    where: { email: DEMO_EMAIL },
    select: { id: true },
  });
  if (!demoUser) {
    console.log(`Note: demo user ${DEMO_EMAIL} not found. Run: npx prisma db seed`);
  }

  const users = await findUsersToDelete();
  if (users.length === 0) {
    console.log(`Nothing to delete: ${DEMO_EMAIL} is the only user.`);
    return;
  }

  console.log(`\nUsers to delete (${users.length}), keeping ${DEMO_EMAIL}:`);
  console.table(
    users.map(({ email, name, createdAt, _count }) => ({
      email: email ?? "(no email)",
      name: name ?? "",
      created: createdAt.toISOString().slice(0, 10),
      ..._count,
    })),
  );

  if (!confirmed) {
    console.log(`\nDry run: nothing was deleted. Re-run with ${CONFIRM_FLAG} to delete.`);
    return;
  }

  const deleted = await deleteUsers(users.map((user) => user.id));
  console.log("\n✔ Deleted:");
  console.table(deleted);
}

main()
  .catch((error: unknown) => {
    console.error("✘ Deleting users failed:", error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
