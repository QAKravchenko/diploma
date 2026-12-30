import { defineConfig, devices } from "@playwright/test";
import { env } from "@config";

export default defineConfig({
  testDir: "./tests",
  testMatch: "**/*.spec.ts",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : 2,
  timeout: 45_000,
  expect: {
    timeout: 10_000,
  },
  reporter: [
    [process.env.CI ? "github" : "list"],
    ["html", { open: "never" }],
  ],
  use: {
    baseURL: env.BASE_URL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    ...devices["Desktop Chrome"],
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: env.CAN_START_LOCAL_APP
    ? {
        command: "node scripts/e2e-server.mjs",
        cwd: env.APP_DIR,
        url: "http://127.0.0.1:3106/api/health",
        reuseExistingServer: !process.env.CI,
        timeout: 30_000,
      }
    : undefined,
});
