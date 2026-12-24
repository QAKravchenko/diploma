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
pages/
├── components/
│   └── Header.ts              # Shared navigation header (composed into BasePage)
├── modals/
│   └── ConfirmDialog.ts       # Native window.confirm handler
├── BasePage.ts                # Abstract base page: page, url, header, open(), reload(), cookie assertions
├── SignInPage.ts
├── SignUpPage.ts
├── CoursesPage.ts
├── CourseDetailPage.ts
├── DashboardPage.ts
├── LessonPage.ts
├── AdminCoursesPage.ts
└── AdminCourseDetailPage.ts
```

- All Page Object classes MUST be TypeScript (`.ts`) using `@playwright/test` — never `.py`.
- Keep one `.ts` file per page directly under `pages/<Name>Page.ts` extending `BasePage`.
- Import pages via `@pages/<Name>Page` from fixtures/external modules; inside `pages/`, use relative imports (`./BasePage`, `./components/Header`, `./modals/ConfirmDialog`).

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

Every new `<Name>Page.ts` MUST be registered in `fixtures/index.ts` (camelCase fixture name: `AdminCoursesPage` → `adminCoursesPage`). Components and modals are NOT registered as fixtures — tests access them through their owning Page Object.

## Workflow

1. Read `.agents/skills/dojo-lms-business-context/SKILL.md` for routes, Ukrainian UI labels, and validation messages.
2. Inspect the live UI with `playwright-cli -s=po` when adding new locators (`close` the session when finished).
3. Create/update components or modals first, then the `<Name>Page.ts`.
4. Register any new Page Object in `fixtures/index.ts` (see `playwright-fixtures` skill).
5. Run `npm run check` (`eslint . && tsc --noEmit`) and run the affected spec (`npx playwright test <spec>`).
