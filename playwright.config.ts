import { defineConfig } from "@playwright/test";
const baseURL = "http://127.0.0.1:3184";
export default defineConfig({
  testDir: "./e2e",
  timeout: 45000,
  workers: 1,
  use: {
    baseURL,
    channel: process.env.PLAYWRIGHT_CHANNEL || undefined,
    viewport: { width: 1366, height: 768 },
  },
  webServer: {
    command: "npm run start -- --port 3184",
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 45000,
  },
});
