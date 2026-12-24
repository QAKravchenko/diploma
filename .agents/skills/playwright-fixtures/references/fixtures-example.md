# Fixture Patterns (`dojo.lms.e2e`)

Reference templates matching `fixtures/index.ts`, `fixtures/auth.ts`, and `fixtures/console.ts`.

## 1. Registering a New Page Object (`fixtures/index.ts`)

```ts
import { ProfilePage } from "@pages/ProfilePage";

type AppFixtures = {
  // ...existing fixtures
  profilePage: ProfilePage;
};

const appTest = base.extend<AppFixtures>({
  // ...existing fixtures
  profilePage: async ({ page }, use) => {
    await use(new ProfilePage(page));
  },
});
```

## 2. Standalone API Client Fixture with `finally` Disposal (`fixtures/index.ts`)

```ts
guestApi: async ({ playwright, baseURL }, use) => {
  const origin = baseURL || "http://localhost:3000";
  const ctx = await playwright.request.newContext({ baseURL: origin });
  try {
    await use(new LmsApiClient(ctx, origin));
  } finally {
    await ctx.dispose();
  }
},
```

## 3. LIFO Cleanup Fixture Depending on `adminApi` (`fixtures/index.ts`)

```ts
courseCleanup: async ({ adminApi }, use) => {
  const courseIds: string[] = [];
  await use((id) => courseIds.push(id));

  for (const id of [...courseIds].reverse()) {
    await adminApi.deleteCourse(id);
  }
},
```

## 4. Merging Independent Fixture Modules (`fixtures/index.ts`)

```ts
export const test = mergeTests(appTest, authTest, consoleTest);
export { expect } from "@playwright/test";
```
