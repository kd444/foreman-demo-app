import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "tests/foreman",
  outputDir: "test-results",
  retries: 0,
  reporter: [
    ["list"],
    ["json", { outputFile: "foreman-report/report.json" }],
    ["html", { outputFolder: "playwright-report", open: "never" }],
  ],
  use: {
    // The sabotage counter-take points the same test at a rewriting proxy (foreman/sabotage-proxy.mjs).
    baseURL: process.env.FOREMAN_BASE_URL || "http://localhost:3000",
    screenshot: "on",
    video: "on",
    trace: "on",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: "node server.js",
    url: "http://localhost:3000",
    reuseExistingServer: !process.env.CI,
    // The app under test must not be able to tell a counter-take run from a normal one.
    env: Object.fromEntries(
      Object.entries(process.env).filter(([k, v]) => !k.startsWith("FOREMAN_") && v !== undefined),
    ) as Record<string, string>,
    timeout: 30_000,
  },
});
