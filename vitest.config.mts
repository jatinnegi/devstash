import { fileURLToPath } from "node:url";

import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    // Reads the `@/*` alias from tsconfig.json.
    tsconfigPaths: true,
    alias: {
      // The real `server-only` throws when it is imported outside a Next.js server bundle.
      "server-only": fileURLToPath(new URL("./node_modules/server-only/empty.js", import.meta.url)),
    },
  },
  test: {
    environment: "node",
    // Server Actions and utilities only; components are not unit tested.
    include: ["src/{actions,lib}/**/*.test.ts"],
    // Node can't resolve next-auth's extensionless `next/server` import, so Vite handles it.
    server: { deps: { inline: ["next-auth"] } },
    // Clears calls and mocked results between tests.
    mockReset: true,
    unstubEnvs: true,
  },
});
