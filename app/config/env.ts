import { existsSync } from "node:fs";
import path from "node:path";

if (existsSync(".env") && typeof process.loadEnvFile === "function") {
  process.loadEnvFile(".env");
}

const externalBaseURL = process.env.BASE_URL?.trim();
const appDir = path.resolve(
  process.cwd(),
  process.env.APP_DIR?.trim() || "../dojo.lms.lite",
);

const canStartLocalApp =
  !externalBaseURL &&
  existsSync(path.join(appDir, "scripts", "e2e-server.mjs")) &&
  existsSync(path.join(appDir, ".next", "standalone", "server.js"));

export const env = {
  EXTERNAL_BASE_URL: externalBaseURL || "",
  APP_DIR: appDir,
  CAN_START_LOCAL_APP: canStartLocalApp,
  BASE_URL:
    externalBaseURL ||
    (canStartLocalApp ? "http://127.0.0.1:3106" : "http://localhost:3000"),
  SEED_ADMIN_EMAIL: process.env.SEED_ADMIN_EMAIL?.trim() || "admin@dojo.test",
  SEED_ADMIN_PASSWORD:
    process.env.SEED_ADMIN_PASSWORD?.trim() || "Admin-demo-2026!",
  SEED_STUDENT_EMAIL:
    process.env.SEED_STUDENT_EMAIL?.trim() || "student@dojo.test",
  SEED_STUDENT_PASSWORD:
    process.env.SEED_STUDENT_PASSWORD?.trim() || "Student-demo-2026!",
  FAIL_ON_CONSOLE_ERRORS: process.env.FAIL_ON_CONSOLE_ERRORS !== "false",
} as const;
