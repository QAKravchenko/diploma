---
name: playwright-network
description: >-
  Rules for page.waitForResponse / page.waitForRequest inside Page Objects in
  dojo.lms.e2e. Use when confirming a mutation/ajax request finished, asserting
  status or JSON payload, or capturing a created entity ID for courseCleanup.
---

# Playwright Network Waits (`dojo.lms.e2e`)

Docs: [page.waitForResponse](https://playwright.dev/docs/api/class-page#page-wait-for-response), [page.waitForRequest](https://playwright.dev/docs/api/class-page#page-wait-for-request).

## When to Use Which

| Need | Use |
| --- | --- |
| Confirm mutation finished + check HTTP status / JSON body | `page.waitForResponse(predicate)` |
| Inspect what the browser sent (payload, query, headers) | `page.waitForRequest(predicate)` → `request.postDataJSON()` |
| Both request payload and response body | `waitForResponse`, then `response.request()` |
| Pure UI update with no needed network check | Web-first UI assertion only (`toBeVisible`, `toHaveText`, `toHaveURL`) |

## Rules

1. **Start waiting BEFORE the triggering action.** Create `const responsePromise = this.page.waitForResponse(...)`, click/submit, then `await responsePromise`. Never await after the click — the response may already have arrived.
   ```ts
   const responsePromise = this.page.waitForResponse(
     (res) =>
       /\/api\/courses$/.test(res.url()) && res.request().method() === "POST",
   );
   await this.createButton.click();
   const res = await responsePromise;
   ```
2. **Use a narrow function predicate matching URL + HTTP method ONLY.** Never filter by status inside the predicate — if the server returns `500` or `400`, filtering by `status === 201` turns a clear status assertion failure into a 45-second timeout.
3. **Assert in order: HTTP status → JSON body (if needed) → web-first UI assertions.** A `200`/`201` response does not prove the UI rendered the new state.
4. **Slow endpoints:** pass `{ timeout: 30_000 }` on `waitForResponse` if needed. Never use `waitForTimeout` or `networkidle` (both are ESLint errors in this repo).
5. **Keep network waits strictly inside Page Objects.** Never call `page.waitForResponse` or `page.waitForRequest` directly inside `tests/*.spec.ts`.
6. **One wait per expected request.** If a click triggers multiple sequential requests whose completion affects the next step, register all predicates before clicking and assert each status.
7. **Do not mock backend requests with `page.route`** unless a scenario explicitly tests offline/mocked error handling — E2E specs verify real Dojo LMS Lite behavior.

## Pattern: Capture Created Entity ID & Register LIFO Cleanup

When a UI action creates a course (e.g. `AdminCoursesPage.createCourse`), return the created `id` from the parsed JSON response and register it immediately with `courseCleanup(courseId)` **before** any assertion that could fail:

```ts
// Inside pages/AdminCoursesPage.ts
const responsePromise = this.page.waitForResponse(
  (res) =>
    /\/api\/courses$/.test(res.url()) && res.request().method() === "POST",
);
await this.createButton.click();
const res = await responsePromise;
expect(res.status()).toBe(201);
const { id } = (await res.json()) as { id: string };
await expect(this.page).toHaveURL(new RegExp(`/admin/courses/${id}$`));
return id;
```

```ts
// Inside tests/courses.spec.ts
courseId = await adminCoursesPage.createCourse({ ... });
courseCleanup(courseId); // registered right away; deleted in LIFO order in teardown
```

## Negative 4xx Requests & Console Error Guard

When a negative UI test intentionally triggers a `400`, `401`, or `409` response, Chromium logs `Failed to load resource: the server responded with a status of 4xx` to the browser console. Allowlist that exact expected error in the `test.describe` block:

```ts
test.use({
  ignoredConsoleErrors: [/Failed to load resource.*status of 40[09]/],
});
```
