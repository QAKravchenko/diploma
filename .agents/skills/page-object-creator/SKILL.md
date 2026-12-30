---
name: page-object-creator
description: >-
  Create or extend single-file TypeScript Page Objects, shared components, and
  modals under pages/ in dojo.lms.e2e. Use when adding a new page class, page
  methods or locators, extracting reusable UI blocks (Header, etc.), or handling
  modals/dialogs (ConfirmDialog).
---

# Page Object Creator (`dojo.lms.e2e`)

Model the Dojo LMS Lite UI using single-file TypeScript Page Objects under `pages/`, composed of reusable components (`pages/components/`) and modals/dialogs (`pages/modals/`).

Read the reference templates in this skill folder before writing code:

| File | Shows |
| --- | --- |
| `references/ExamplePage.md` | `BasePage` + single-file `<Name>Page.ts` with private locators, network waits, and `expect*` methods |
| `references/ExampleComponent.md` | Scoped singleton component (`Header.ts`) built from a `root` locator |
| `references/ExampleModal.md` | Native/UI dialog wrapper (`ConfirmDialog.ts`) using `acceptDuring(...)` |

## Folder Structure

```text
app/ui/
├── components/
│   ├── BaseComponent.ts
│   ├── HeaderComponent/       # HeaderComponent.ts + HeaderComponentLocators.ts
│   └── index.ts               # @components
├── modals/
│   ├── ConfirmDialog.ts       # Native window.confirm handler
│   └── index.ts
├── pages/
│   ├── BaseLocator.ts
│   ├── BasePage.ts            # Owns HeaderComponent, open(), reload(), cookie assertions
│   ├── <Name>Page/            # <Name>Page.ts + <Name>PageLocators.ts + optional <Name>PageTexts.ts
│   └── index.ts               # @pages
└── texts.ts                   # @texts barrel re-exporting all *Texts.ts
```

- All Page Object classes MUST be TypeScript (`.ts`) using `@playwright/test` — never `.py`.
- Keep one folder per page under `app/ui/pages/<Name>Page/` with `<Name>Page.ts` (extends `BasePage`), `<Name>PageLocators.ts` (extends `BaseLocator`), and `<Name>PageTexts.ts` when needed.
- Export every page from `app/ui/pages/index.ts` (`@pages`) and every `*Texts.ts` from `app/ui/texts.ts` (`@texts`). Inside `app/ui/`, import siblings directly (`./<Name>PageLocators`, `../BasePage`, `../components`, `../../modals`).

## Dependency Rules (No Import Cycles)

```text
pages ──► modals ──► components
  └─────────────────────►┘
```

- Pages may import `BasePage`, `modals/*`, and `components/*`.
- Modals may import `components/*`, never pages.
- Components never import modals or pages.

## When to Extract a Component or Modal

Extract when any of these holds:
1. A UI block appears on 2+ pages (e.g. `Header` in `BasePage`).
2. A block repeats cleanly inside a page and carries its own actions/assertions.
3. It is a confirmation dialog or modal overlay with an open/accept/close lifecycle (e.g. `ConfirmDialog`).

Do not extract speculative components for single-use elements.

## Composition & Locator Rules

- `BasePage` instantiates `readonly header: Header` once; every page inherits it (`dashboardPage.header.expectSignedInAs(...)`).
- Keep all locators as `private readonly` fields assigned in the constructor — never expose raw `Locator` fields to test specs.
- Prefer semantic, user-facing locators in priority order:
  1. `getByRole(..., { name: "...", exact: true })`
  2. `getByLabel("...", { exact: true })`
  3. `getByText("...", { exact: true })`
  4. Scoped CSS (`page.locator("article.card")`, `this.root.locator(".username")`) only when ARIA roles/labels are insufficient.
- Scope component locators to `this.root` (e.g. `this.root = page.locator("header")`).
- For dynamic / value-dependent items (e.g. course card by title, roster row by email), keep the container list locator as a field and narrow it inside a method with `.filter({ has: ... })` or `.filter({ hasText: ... })`.

## Method & Assertion Rules

- Name action methods after user intent: `signIn`, `register`, `filter`, `enroll`, `submitQuiz`, `uploadFile`, `deleteCourse`.
- Express all assertions as `expect*` methods returning `Promise<void>` using Playwright web-first assertions (`toBeVisible`, `toHaveText`, `toContainText`, `toHaveCount`, `toHaveURL`). Never return `isVisible()` booleans for tests to assert.
- Follow `playwright-network` for every mutating UI click: register `const responsePromise = this.page.waitForResponse(...)` BEFORE clicking, assert exact HTTP status, then assert UI state.
- **Forbidden:** `waitForTimeout`, `networkidle`, `console.log`, `any`, hardcoded test credentials.

## Mandatory Fixture Registration

Every new `<Name>Page` MUST be exported in `app/ui/pages/index.ts` AND registered in `tests/fixtures/pagesFixtures.ts` (camelCase fixture name: `AdminCoursesPage` → `adminCoursesPage`). Components and modals are NOT registered as fixtures — tests access them through their owning Page Object. ESLint forbids importing `@pages` or `@components` in `tests/e2e/**/*.spec.ts`.

## Workflow

1. Read `.agents/skills/dojo-lms-business-context/SKILL.md` for routes, Ukrainian UI labels, and validation messages.
2. Inspect the live UI with `playwright-cli -s=po` when adding new locators (`close` the session when finished).
3. Create/update components or modals first, then the `<Name>Page.ts`.
4. Register any new Page Object in `fixtures/index.ts` (see `playwright-fixtures` skill).
5. Run `npm run check` (`eslint . && tsc --noEmit`) and run the affected spec (`npx playwright test <spec>`).
