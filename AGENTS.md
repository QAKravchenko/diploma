# AGENTS.md

This file provides guidance for AI coding agents and engineers working in **dojo.lms.e2e**.

## What This Is

Playwright + TypeScript end-to-end test automation framework for **Dojo LMS Lite**. When `BASE_URL` is not set and `../dojo.lms.lite` (or `APP_DIR`) has a standalone build, `playwright.config.ts` automatically starts `scripts/e2e-server.mjs` via `webServer` on `http://127.0.0.1:3106` with a fresh seeded SQLite database; otherwise it targets `BASE_URL` (default `http://localhost:3000`). Tests run sequentially (`workers: 1`, `fullyParallel: false`).

## Commands

```bash
npm ci && npx playwright install chromium          # Setup
npm test                                           # Run all E2E tests (headless Chromium)
npm run test:headed                                # Run with visible browser
npm run test:ui                                    # Open Playwright UI Mode
npx playwright test tests/auth.spec.ts             # Run one spec file
npx playwright test -g "E2E-0014"                  # Run one test by unique [E2E-xxxx] ID
npx playwright test --grep @smoke                  # Run by tag (@e2e, @smoke, @auth, @security, ...)
npm run check                                      # Lint (eslint .) + TypeScript (tsc --noEmit)
npm run report                                     # Open HTML test report
```

Override target server or console error guard via environment variables (see `.env.example`):

```powershell
$env:BASE_URL="http://127.0.0.1:3106"; npm test
$env:FAIL_ON_CONSOLE_ERRORS="false"; npm test
```

## Architecture

Four clean layers wired with TypeScript path aliases in `tsconfig.json` (`@pages/*`, `@api`, `@data`, `@fixtures`):

- **`pages/`** — Single-file TypeScript Page Objects extending `BasePage.ts` (shared `Header`, `open()`, `reload()`, `dojo_session` cookie assertions). Shared UI blocks live in `pages/components/` (`Header.ts`); native/UI dialogs live in `pages/modals/` (`ConfirmDialog.ts`). All locators are `private readonly` fields; assertions are web-first `expect*` methods; network waits (`page.waitForResponse` before clicking) live inside Page Objects.
- **`api/LmsApiClient.ts`** (`@api`) — Unified JSON REST API client over `APIRequestContext` for fast test seeding, role/access verification (`403`/`404`/`200`), homework review, and idempotent cleanup. Sends `Origin` header on all `POST`/`PATCH`/`DELETE` mutations.
- **`fixtures/`** (`@fixtures`) — Modular Playwright fixtures merged via `mergeTests(appTest, authTest, consoleTest)` in `fixtures/index.ts`:
  - `fixtures/auth.ts` — `userToLogin` option + `storageState` override that caches API login cookies in `.auth/<origin>__<email>.json` and re-validates via `GET /dashboard`.
  - `fixtures/console.ts` — `{ auto: true }` `consoleErrors` fixture collecting `console.error` and `pageerror`, attaching `browser-console-errors`, and failing tests on unexpected errors (override expected 4xx errors per-`describe` via `ignoredConsoleErrors`).
  - `fixtures/index.ts` — 8 Page Object fixtures (`signInPage`, `signUpPage`, `coursesPage`, `courseDetailPage`, `dashboardPage`, `lessonPage`, `adminCoursesPage`, `adminCourseDetailPage`), 4 API clients (`guestApi`, `browserApi`, `adminApi`, `studentApi`), and LIFO `courseCleanup`. **Every new Page Object MUST be registered in `fixtures/index.ts`.**
- **`data/testData.ts`** (`@data`) — Seeded users (`adminUser`, `studentUser`), `demoCourse`, uniqueness factories (`createUniqueUser()`, `createCourseTitle()`), DDT tables (`invalidRegistrationCases`), and exercise/file samples (`sampleQuiz`, `sampleCode`, `fileSamples`).
- **`tests/`** — High-level domain specs (`auth.spec.ts`, `courses.spec.ts`, `learning.spec.ts`, `practice.spec.ts`) using `[E2E-xxxx]` IDs, `{ tag: ["@e2e", ...] }`, and `await test.step(...)`.

## Non-Negotiable Conventions

- Always import `{ test }` from `@fixtures` (never `@playwright/test`) and data from `@data`.
- Never use raw `page`, `locator`, `new <Name>Page(...)`, `new LmsApiClient(...)`, `for()`, `if()`, `console.log`, `waitForTimeout`, or `networkidle` inside `tests/*.spec.ts`.
- Never use `any` or `console.log` anywhere in the codebase (`npm run check` enforces ESLint + strict TypeScript).
- Always register created courses immediately with `courseCleanup(courseId)` before assertions that could fail.
- Never run logout tests using shared `studentUser` or `adminUser` (server logout invalidates cached `.auth/` cookies) — use `createUniqueUser()` instead.
- On negative 4xx UI tests, allowlist only the expected status pattern with `test.use({ ignoredConsoleErrors: [...] })`.
- CI (`.github/workflows/playwright.yml`) runs `npm run check`, boots an isolated `qa-senpai/dojo.lms.lite` server on `http://127.0.0.1:3106` when `base_url` is not provided, runs `npx playwright test`, and uploads `playwright-report/` + `test-results/`.

## Agent Tooling in `.agents/`

- **Skills (`.agents/skills/`):**
  - `dojo-lms-business-context` — domain routes, Ukrainian UI labels, validation messages, quirks (read before planning/generating/healing).
  - `page-object-creator` — single-file Page Objects, `components/`, `modals/` + reference examples.
  - `playwright-fixtures` — `fixtures/auth.ts`, `fixtures/console.ts`, `fixtures/index.ts`, `mergeTests` + reference examples.
  - `api-controller-creator` — extending `api/LmsApiClient.ts` + reference example.
  - `playwright-network` — `waitForResponse`/`waitForRequest` rules and LIFO cleanup pattern.
  - `playwright-project-structure` — repository layout and scaffolding/migration guide.
  - `playwright-cli` — vendor Playwright CLI browser exploration & debugging reference.
- **Agents (`.agents/agents/`):**
  - `playwright-test-planner` — explores with `playwright-cli -s=planner` and saves plans to `specs/<feature>.plan.md`.
  - `playwright-test-generator` — rehearses selectors with `playwright-cli -s=generator` and generates specs + Page Object/fixture updates.
  - `playwright-test-healer` — diagnoses failures (`--debug=cli` + `playwright-cli attach`), fixes selectors/assertions in `pages/` or `api/`, verifies with `npm run check` and `npm test`.

## Project Documentation (`docs/`)

- `docs/HOW_IT_WORKS.md` — step-by-step architecture guide.
- `docs/TESTS_EXECUTION_GUIDE.md` — execution order, fixture lifecycle, dependencies, and all 15 test flows.
- `docs/architecture-visual.html` — standalone interactive visual explorer.
