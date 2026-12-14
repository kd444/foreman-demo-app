import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "tests",
  workers: 1,
  retries: 0,
  reporter: [["list"]],
  use: { baseURL: process.env.BASE_URL || "http://localhost:3000", video: process.env.FOREMAN_VIDEO ? "on" : "off" },
  outputDir: process.env.FOREMAN_OUT || "test-results",
  webServer: { command: "node app/server.mjs", url: "http://localhost:3000/api/orders/42", reuseExistingServer: true },
});
