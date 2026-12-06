import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import path from "node:path";

export default defineConfig({
  plugins: [react()],
  test: {
    // Node for the service/route suites, jsdom for component suites; each file
    // declares its environment with a `@vitest-environment` docblock.
    environment: "node",
    include: ["tests/**/*.test.{ts,tsx}"],
    globals: true,
    // Each suite gets its own throwaway database file.
    setupFiles: ["tests/setup.ts"],
    pool: "forks",
    fileParallelism: false,
  },
  resolve: { alias: { "@": path.resolve(import.meta.dirname, "src") } },
});
