import { defineConfig, devices } from "@playwright/test";

// The runner (run.mjs) starts the servers itself and points each pass at one of them.
export default defineConfig({
  testDir: process.env.BENCH_TEST_DIR || "tests",
  retries: 0,
  timeout: 15_000,
  workers: 4,
  use: { baseURL: process.env.FOREMAN_BASE_URL || process.env.BENCH_BASE_URL || "http://localhost:3000" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
});
