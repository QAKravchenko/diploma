---
name: playwright-fixtures
description: >-
  Create, extend, and use Playwright test fixtures in dojo.lms.e2e
  (fixtures/auth.ts, fixtures/console.ts, fixtures/index.ts). Use when adding a
  new Page Object (MUST be registered in fixtures/index.ts), adding API client
  or cleanup fixtures, or configuring auth/console options.
---

# Playwright Fixtures (`dojo.lms.e2e`)

Fixtures give every test a fresh, isolated environment and eliminate `beforeEach`/`afterEach` boilerplate and `new XPage(page)` calls inside specs.

Official docs: https://playwright.dev/docs/test-fixtures — check them whenever unsure about `scope`, `auto`, `option`, `mergeTests`, or teardown order. Read `references/fixtures-example.md` before editing.

## Layout

```text
tests/fixtures/
├── pagesFixtures.ts     # 8 Page Object fixtures
├── apiFixtures.ts       # guestApi, browserApi, adminApi, studentApi, courseCleanup
├── authFixtures.ts      # userToLogin option + storageState override (via @utils ensureAuthState)
├── consoleFixtures.ts   # auto consoleErrors + failOnConsoleErrors / ignoredConsoleErrors
└── index.ts             # mergeTests(pagesTest, apiTest, authTest, consoleTest) + expect
```

All specs import `test` (and `expect` if ever needed) from `@fixtures`, **never** directly from `@playwright/test` or individual fixture modules.

## MANDATORY: Register Every New Page Object

Whenever a new `<Name>Page` is created in `app/ui/pages/`, export it from `app/ui/pages/index.ts` and register it in `tests/fixtures/pagesFixtures.ts` in the same change:
1. Import `<Name>Page` from `@pages`.
2. Add `<camelCaseName>Page: <Name>Page;` to `type PageFixtures`.
3. Add `<camelCaseName>Page: async ({ page }, use) => { await use(new <Name>Page(page)); },` to `test`.

Components (`pages/components/`) and modals (`pages/modals/`) are **NOT** registered as fixtures — tests access them through their owning Page Object (`dashboardPage.header`, etc.).

## Authentication (`fixtures/auth.ts`)

- Default `userToLogin` is `null` → test runs as an unauthenticated guest (`{ cookies: [], origins: [] }`).
- To start a `test.describe` authenticated, set `test.use({ userToLogin: studentUser })` or `test.use({ userToLogin: adminUser })`.
- `ensureAuthState()` caches session cookies in `.auth/<safeOrigin>__<safeEmail>.json`, validates cached files once per run with `GET /dashboard` (`maxRedirects: 0`), and re-authenticates via `POST /api/auth/sign-in` only if missing or expired.
- **Important:** Do NOT run logout tests using the shared `studentUser` or `adminUser` — server-side logout invalidates the cached session cookie for subsequent tests. Always use `createUniqueUser()` + `guestApi.signUp(user)` for sign-out tests (see `E2E-0005`).

## Console Error Guard (`fixtures/console.ts`)

- `consoleErrors` is an `{ auto: true }` fixture that listens to `page.on("console")` (`error`) and `page.on("pageerror")` on every test.
- Controlled by `failOnConsoleErrors` (defaults to `process.env.FAIL_ON_CONSOLE_ERRORS !== "false"`) and `ignoredConsoleErrors: RegExp[]`.
- On intentional 4xx negative specs, add `test.use({ ignoredConsoleErrors: [/Failed to load resource.*status of 40[019]/] })` inside the negative `test.describe`.
- Always removes listeners after `use()` and attaches `browser-console-errors` text artifact when errors occurred.

## Writing & Composing Fixtures

- **Setup before `use`, teardown after `use`:** teardown code after `await use(...)` runs even if the test fails. Wrap disposable resources (`APIRequestContext`) in `try { await use(...) } finally { await ctx.dispose(); }`.
- **Declare dependencies by destructuring:** e.g. `courseCleanup: async ({ adminApi }, use) => ...` automatically initializes `adminApi` and tears down `courseCleanup` BEFORE `adminApi` disposes.
- **Session sharing:** use `browserApi` (`context.request`) when an API call must share the browser's cookies; use `guestApi`/`adminApi`/`studentApi` for isolated contexts.
- **LIFO cleanup:** `courseCleanup` collects IDs during the test and deletes them in reverse order (`[...courseIds].reverse()`).
- **Composing modules:** keep independent concerns in separate `base.extend` files and merge them via `mergeTests(appTest, authTest, consoleTest)` in `fixtures/index.ts`.

## Workflow

1. Read `fixtures/index.ts`, `fixtures/auth.ts`, and `fixtures/console.ts`. Reuse existing fixtures whenever possible.
2. Make the edit (register new Page Object or add typed fixture).
3. Run `npm run check` (`eslint . && tsc --noEmit`) and verify with `npx playwright test <spec>`.
