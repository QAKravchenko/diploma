import { existsSync, mkdirSync } from "node:fs";
import path from "node:path";
import { test as base, type APIRequest } from "@playwright/test";
import { LmsApiClient } from "@api";
import type { UserCredentials } from "@data";

const AUTH_DIR = path.resolve(process.cwd(), ".auth");
const verifiedCache = new Set<string>();

function stateFilePath(email: string, origin: string): string {
  const safeEmail = email.replace(/[^a-zA-Z0-9._-]/g, "_");
  const safeOrigin = origin.replace(/[^a-zA-Z0-9._-]/g, "_");
  return path.join(AUTH_DIR, `${safeOrigin}__${safeEmail}.json`);
}

export async function ensureAuthState(
  playwrightRequest: APIRequest,
  baseURL: string,
  user: UserCredentials,
): Promise<string> {
  mkdirSync(AUTH_DIR, { recursive: true });
  const filePath = stateFilePath(user.email, baseURL);

  if (verifiedCache.has(filePath) && existsSync(filePath)) {
    return filePath;
  }

  if (existsSync(filePath)) {
    const checkCtx = await playwrightRequest.newContext({
      baseURL,
      storageState: filePath,
    });
    try {
      const api = new LmsApiClient(checkCtx, baseURL);
      if (await api.isSessionActive()) {
        verifiedCache.add(filePath);
        return filePath;
      }
    } finally {
      await checkCtx.dispose();
    }
  }

  const loginCtx = await playwrightRequest.newContext({ baseURL });
  try {
    const api = new LmsApiClient(loginCtx, baseURL);
    await api.signIn(user.email, user.password);
    await loginCtx.storageState({ path: filePath });
    verifiedCache.add(filePath);
    return filePath;
  } finally {
    await loginCtx.dispose();
  }
}

type AuthOptions = {
  userToLogin: UserCredentials | null;
};

export const authTest = base.extend<AuthOptions>({
  userToLogin: [null, { option: true }],

  storageState: async ({ userToLogin, playwright, baseURL }, use) => {
    if (!userToLogin) {
      await use({ cookies: [], origins: [] });
      return;
    }
    const origin = baseURL || "http://localhost:3000";
    const statePath = await ensureAuthState(
      playwright.request,
      origin,
      userToLogin,
    );
    await use(statePath);
  },
});
