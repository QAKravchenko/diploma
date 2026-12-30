---
name: api-controller-creator
description: >-
  Create or extend api/LmsApiClient.ts for fast API setup, verification, and
  cleanup in dojo.lms.e2e. Use when adding new REST API helpers, seeding test
  entities, asserting API authorization (403/404/200), or wiring cleanup.
---

# API Controller Creator (`dojo.lms.e2e`)

Read `references/ExampleController.md` and `api/LmsApiClient.ts` before adding new methods so every helper matches the repository style.

## What `LmsApiClient` Does Here

Dojo LMS Lite exposes a JSON REST API (`/api/...`) authenticated via the `dojo_session` `httpOnly` cookie (`SameSite=Lax`). All mutating requests (`POST`, `PATCH`, `DELETE`) enforce a CSRF `Origin` check matching `baseURL`.

`LmsApiClient` wraps Playwright's `APIRequestContext` and serves three roles:
1. **Fast test seeding (Setup):** create courses, chapters, quizzes, code exercises, grant access, upload files in milliseconds instead of clicking through admin UI.
2. **Backend & security verification:** assert `403` for student mutations, `404` vs `200` for draft/published courses, `403` vs `200` for gated chapters/attachments, and exact file download payloads.
3. **Teardown / cleanup:** delete courses cleanly (`deleteCourse` accepts `200` or `404` for idempotency).

## File Layout & Path Alias

- Keep domain REST controllers in `app/api/` (`AuthController.ts`, `CourseController.ts`, `ChapterController.ts`, `ExerciseController.ts`, `AttachmentController.ts`, `ReviewController.ts`), composed via `app/api/LmsApiClient.ts` and re-exported from `app/api/index.ts` (`@api`).
- Keep shared input/payload types (`UserCredentials`, `QuizData`, `CodeData`, `FilePayload`) in `tests/data/` (`@data`).

## Controller Rules

1. **Dependency injection only:** constructor takes `(private readonly request: APIRequestContext, private readonly origin: string)`. Never create or dispose `APIRequestContext` inside the client — `fixtures/index.ts` owns its lifetime via `try { await use(...) } finally { await ctx.dispose(); }`.
2. **CSRF `Origin` header:** always include `headers: this.headers` (`{ Origin: this.origin }`) on every `POST`, `PATCH`, `PUT`, and `DELETE`.
3. **Path-only URLs:** pass `/api/...` (never hardcode `http://localhost:3000`); `baseURL` comes from the context.
4. **Assert exact status inside methods:** use `expect(res.status(), 'descriptive context').toBe(201)` (or `200` / `403` / `404`). Do not return raw `APIResponse` objects to specs — return plain typed values (such as created `id: string` or `boolean`).
5. **No hardcoded test credentials or fixture state:** accept business inputs from callers (`@data` factories/constants).
6. **No `waitForTimeout`, no retry loops, no `console.log`, no `any`.**

## Exposing Controllers via Fixtures

Tests **never** call `new LmsApiClient(...)`. Use the 4 pre-wired fixtures from `tests/fixtures/apiFixtures.ts` (merged in `tests/fixtures/index.ts`):
- `guestApi` — unauthenticated `APIRequestContext` (for public `404`/`200` checks or `signUp`).
- `browserApi` — wraps `context.request` (shares browser session cookies; use for role-isolation checks like `403` as the logged-in browser user).
- `adminApi` — standalone `APIRequestContext` pre-authenticated via cached `.auth/` `storageState` for `adminUser`.
- `studentApi` — standalone `APIRequestContext` pre-authenticated via cached `.auth/` `storageState` for `studentUser`.

## Workflow

1. Inspect the exact endpoint contract (live via `playwright-cli` `requests` command or from `dojo-lms-business-context`).
2. Add the typed method to `api/LmsApiClient.ts` with `headers: this.headers` on mutations and explicit status assertions.
3. If a new cleanup or role context is needed, wire it in `fixtures/index.ts` following the `playwright-fixtures` skill.
4. Run `npm run check` (`eslint . && tsc --noEmit`) and run the affected spec (`npx playwright test <spec>`).
