import { existsSync } from "node:fs";
import path from "node:path";
import { defineConfig, devices } from "@playwright/test";

const externalBaseURL = process.env.BASE_URL?.trim();
const appDir = path.resolve(
  process.cwd(),
  process.env.APP_DIR?.trim() || "../dojo.lms.lite",
);
const canStartLocalApp =
  !externalBaseURL &&
  existsSync(path.join(appDir, "scripts", "e2e-server.mjs")) &&
  existsSync(path.join(appDir, ".next", "standalone", "server.js"));

const baseURL =
  externalBaseURL ||
  (canStartLocalApp ? "http://127.0.0.1:3106" : "http://localhost:3000");

export default defineConfig({
  testDir: "./tests",
  testMatch: "**/*.spec.ts",
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: 1,
  timeout: 45_000,
  expect: {
    timeout: 10_000,
  },
  reporter: [
    [process.env.CI ? "github" : "list"],
    ["html", { open: "never" }],
  ],
  use: {
    baseURL,
    trace: "on-first-retry",
    screenshot: "only-on-failure",
    ...devices["Desktop Chrome"],
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: canStartLocalApp
    ? {
        command: "node scripts/e2e-server.mjs",
        cwd: appDir,
        url: "http://127.0.0.1:3106/api/health",
        reuseExistingServer: !process.env.CI,
        timeout: 30_000,
      }
    : undefined,
});
