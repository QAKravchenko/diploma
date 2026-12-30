import { existsSync, mkdirSync } from "node:fs";
import path from "node:path";
import type { APIRequest } from "@playwright/test";
import { AuthController } from "@api";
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
      const auth = new AuthController(checkCtx, baseURL);
      if (await auth.isSessionActive()) {
        verifiedCache.add(filePath);
        return filePath;
      }
    } finally {
      await checkCtx.dispose();
    }
  }

  const loginCtx = await playwrightRequest.newContext({ baseURL });
  try {
    const auth = new AuthController(loginCtx, baseURL);
    await auth.signIn(user.email, user.password);
    await loginCtx.storageState({ path: filePath });
    verifiedCache.add(filePath);
    return filePath;
  } finally {
    await loginCtx.dispose();
  }
}
