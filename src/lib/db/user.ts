import "server-only";

import { connection } from "next/server";
import { cache } from "react";

import { prisma } from "@/lib/db";

// Seeded by prisma/seed.ts. Stands in for the session user until Auth.js is set up.
const DEMO_USER_EMAIL = "demo@devstash.io";

export const getCurrentUserId = cache(async (): Promise<string> => {
  // The current user is per-request data (Auth.js will read cookies here), so
  // opt out of prerendering instead of hitting the database at build time.
  await connection();

  const user = await prisma.user.findUnique({
    where: { email: DEMO_USER_EMAIL },
    select: { id: true },
  });
  if (!user) {
    throw new Error(
      `Demo user ${DEMO_USER_EMAIL} not found. Run \`npx prisma db seed\`.`,
    );
  }
  return user.id;
});
