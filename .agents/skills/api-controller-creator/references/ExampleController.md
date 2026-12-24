# Example API Controller Pattern (`dojo.lms.e2e`)

Reference template matching `api/LmsApiClient.ts` and its fixture wiring in `fixtures/index.ts`.

## 1. Adding a Typed Seeding + Verification Method (`api/LmsApiClient.ts`)

```ts
import { expect, type APIRequestContext } from "@playwright/test";

export class LmsApiClient {
  constructor(
    private readonly request: APIRequestContext,
    private readonly origin: string,
  ) {}

  private get headers() {
    return { Origin: this.origin };
  }

  // Seeding mutation: always send Origin header, assert exact 201, return plain id
  async createCourse(input: {
    title: string;
    description?: string;
    category?: string;
    published?: boolean;
  }): Promise<string> {
    const res = await this.request.post("/api/courses", {
      headers: this.headers,
      data: {
        title: input.title,
        description: input.description ?? "Опис тестового курсу",
        category: input.category ?? "QA",
        published: input.published ?? true,
      },
    });
    expect(res.status(), `Create course failed: ${input.title}`).toBe(201);
    return ((await res.json()) as { id: string }).id;
  }

  // Idempotent cleanup: accept 200 (deleted) or 404 (already deleted during the test)
  async deleteCourse(courseId: string): Promise<void> {
    const res = await this.request.delete(`/api/courses/${courseId}`, {
      headers: this.headers,
      data: {},
    });
    expect([200, 404]).toContain(res.status());
  }

  // Security / contract assertion: never return raw APIResponse to specs
  async expectCoursePublicStatus(
    courseId: string,
    expectedStatus: 200 | 404,
  ): Promise<void> {
    const res = await this.request.get(`/api/courses/${courseId}`);
    expect(res.status()).toBe(expectedStatus);
  }
}
```

## 2. Exposing via Fixture with Guaranteed Disposal (`fixtures/index.ts`)

```ts
adminApi: async ({ playwright, baseURL }, use) => {
  const origin = baseURL || "http://localhost:3000";
  const storageState = await ensureAuthState(
    playwright.request,
    origin,
    adminUser,
  );
  const ctx = await playwright.request.newContext({
    baseURL: origin,
    storageState,
  });
  try {
    await use(new LmsApiClient(ctx, origin));
  } finally {
    await ctx.dispose();
  }
},
```
