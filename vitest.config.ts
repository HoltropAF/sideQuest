import { defineConfig } from "vitest/config";

// Unit tests only: the browser checks in e2e/ are run by `pnpm e2e`.
export default defineConfig({ test: { include: ["src/**/*.test.ts"] } });
