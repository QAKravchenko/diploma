import { test as base } from "@playwright/test";
import { env } from "@config";
import type { UserCredentials } from "@data";
import { ensureAuthState } from "@utils";

type AuthOptions = {
  userToLogin: UserCredentials | null;
};

export const test = base.extend<AuthOptions>({
  userToLogin: [null, { option: true }],

  storageState: async ({ userToLogin, playwright, baseURL }, use) => {
    if (!userToLogin) {
      await use({ cookies: [], origins: [] });
      return;
    }
    const origin = baseURL || env.BASE_URL;
    const statePath = await ensureAuthState(
      playwright.request,
      origin,
      userToLogin,
    );
    await use(statePath);
  },
});
