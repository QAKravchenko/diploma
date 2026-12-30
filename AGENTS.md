# AGENTS.md

This file provides guidance for AI coding agents and engineers working in **dojo.lms.e2e**.

## What This Is

Playwright + TypeScript end-to-end test automation framework for **Dojo LMS Lite**, structured with clean separation between application abstractions (`app/`) and test suites (`tests/`). When `BASE_URL` is not set and `../dojo.lms.lite` (or `APP_DIR`) has a standalone build, `playwright.config.ts` automatically starts `scripts/e2e-server.mjs` via `webServer` on `http://127.0.0.1:3106` with a fresh seeded SQLite database; otherwise it targets `BASE_URL` (default `http://localhost:3000`). Tests run in parallel locally (`fullyParallel: true`, `workers: 2`) and sequentially in CI (`workers: 1`).

## Commands

```bash
npm ci && npx playwright install chromium          # Setup
npm test                                           # Run all E2E tests (headless Chromium)
npm run test:headed                                # Run with visible browser
npm run test:ui                                    # Open Playwright UI Mode
npx playwright test tests/e2e/auth/auth.spec.ts    # Run one spec file
npx playwright test -g "E2E-0014"                  # Run one test by unique [E2E-xxxx] ID
npx playwright test --grep @smoke                  # Run by tag (@e2e, @smoke, @auth, @security, ...)
npm run check                                      # Lint (eslint .) + TypeScript (tsc --noEmit)
npm run report                                     # Open HTML test report
```

Override target server or console error guard via `.env` (see `.env.example`) or environment variables:

```powershell
$env:BASE_URL="http://127.0.0.1:3106"; npm test
$env:FAIL_ON_CONSOLE_ERRORS="false"; npm test
```

## Architecture

Structured into two top-level roots (`app/` and `tests/`) wired with 8 TypeScript path aliases in `tsconfig.json` (`@pages`, `@components`, `@texts`, `@api`, `@config`, `@utils`, `@fixtures`, `@data`):

```text
app/
├── api/                          # Domain API controllers + LmsApiClient facade (@api)
│   ├── AuthController.ts
│   ├── CourseController.ts
│   ├── ChapterController.ts
│   ├── ExerciseController.ts
│   ├── AttachmentController.ts
│   ├── ReviewController.ts
│   ├── LmsApiClient.ts
│   └── index.ts
├── config/
│   └── env.ts                    # Centralized env config (@config)
├── ui/
│   ├── components/               # BaseComponent + Header, Quiz, CodeExercise, Homework components (@components)
│   ├── modals/                   # ConfirmDialog + barrel
│   ├── pages/                    # BaseLocator, BasePage + folder per page (<Name>Page.ts, Locators.ts, Texts.ts) (@pages)
│   └── texts.ts                  # Central barrel of all UI texts (@texts)
└── utils/                        # Cached auth storageState + uniqueSuffix (@utils)
tests/
├── fixtures/                     # pagesFixtures, apiFixtures, authFixtures, consoleFixtures + mergeTests index (@fixtures)
├── data/                         # users, courses, exercises, files + barrel (@data)
└── e2e/
    ├── auth/                     # auth.spec.ts + sign-up.data.ts
    ├── courses/                  # courses.spec.ts
    ├── learning/                 # learning.spec.ts
    └── practice/                 # practice.spec.ts
```

## Non-Negotiable Conventions

- Always import `{ test }` from `@fixtures` (never `@playwright/test`), data from `@data`, and UI texts from `@texts`.
- ESLint enforces `no-restricted-imports`: specs (`tests/e2e/**/*.spec.ts`, `tests/e2e/**/*.data.ts`) MUST NOT import `@pages` or `@components` directly — obtain Page Objects only from `@fixtures`.
- Never use raw `page`, `locator`, `new <Name>Page(...)`, `new LmsApiClient(...)`, `for()`, `if()`, `console.log`, `waitForTimeout`, or `networkidle` inside `tests/e2e/**/*.spec.ts`.
- Keep locators in `<Name>PageLocators.ts` (extending `BaseLocator`), UI texts in `<Name>PageTexts.ts` (re-exported via `app/ui/texts.ts`), and actions + `expect*` web-first assertions + `waitForResponse` in `<Name>Page.ts`.
- Register every new Page Object in `app/ui/pages/index.ts` AND `tests/fixtures/pagesFixtures.ts`.
- Always register created courses immediately with `courseCleanup(courseId)` before assertions that could fail.
- Never run logout tests using shared `studentUser` or `adminUser` (server logout invalidates cached `.auth/` cookies) — use `createUniqueUser()` instead.
- On negative 4xx UI tests, allowlist only the expected status pattern with `test.use({ ignoredConsoleErrors: [...] })`.
- CI (`.github/workflows/playwright.yml`) runs `npm run check`, boots an isolated `qa-senpai/dojo.lms.lite` server on `http://127.0.0.1:3106` when `base_url` is not provided, runs `npx playwright test`, and uploads `playwright-report/` + `test-results/`.

## Agent Tooling in `.agents/`

- **Skills (`.agents/skills/`):** `dojo-lms-business-context`, `page-object-creator`, `playwright-fixtures`, `api-controller-creator`, `playwright-network`, `playwright-project-structure`, `playwright-cli`.
- **Agents (`.agents/agents/`):** `playwright-test-planner`, `playwright-test-generator`, `playwright-test-healer`.

## Project Documentation (`docs/`)

- `docs/HOW_IT_WORKS.md` — step-by-step architecture guide.
- `docs/TESTS_EXECUTION_GUIDE.md` — execution order, fixture lifecycle, dependencies, and all 15 test flows.
- `docs/architecture-visual.html` — standalone interactive visual explorer.
