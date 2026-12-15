// Prisma 7 no longer loads .env automatically for the CLI.
import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    // Direct (non-pooled) Neon connection for migrations and other CLI commands.
    // process.env (not env()) so `prisma generate` works without a database URL.
    url: process.env.DIRECT_URL,
  },
});
