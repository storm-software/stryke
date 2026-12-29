import { defineConfig } from "vitest/config";

export default defineConfig(() => ({
  resolve: {
    tsconfigPaths: true
  },
  root: import.meta.dirname,
  cacheDir: "../../node_modules/.vite/packages/trpc-next",
  test: {
    name: "trpc-next",
    watch: false,
    globals: true,
    environment: "node",
    // @trpc imports "next/*" without extensions, which Node's ESM resolver rejects
    server: { deps: { inline: [/@trpc\//] } },
    include: ["tests/**/*.test.{js,mjs,cjs,ts,mts,cts,jsx,tsx}"],
    reporters: ["default"],
    coverage: {
      reportsDirectory: "../../coverage/packages/trpc-next",
      provider: "v8" as const
    }
  }
}));
