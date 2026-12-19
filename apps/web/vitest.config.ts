import { defineConfig } from "vitest/config";

// Unit tests sit next to the code; Playwright owns e2e/.
export default defineConfig({ resolve: { tsconfigPaths: true }, test: { include: ["src/**/*.test.ts"] } });
