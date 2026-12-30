import { expect, type APIRequestContext } from "@playwright/test";

export class CourseController {
  constructor(
    private readonly request: APIRequestContext,
    private readonly origin: string,
  ) {}

  private get headers() {
    return { Origin: this.origin };
  }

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

  async deleteCourse(courseId: string): Promise<void> {
    const res = await this.request.delete(`/api/courses/${courseId}`, {
      headers: this.headers,
      data: {},
    });
    expect([200, 404]).toContain(res.status());
  }

  async grantAccess(courseId: string, email: string): Promise<void> {
    const res = await this.request.post(`/api/courses/${courseId}/students`, {
      headers: this.headers,
      data: { email },
    });
    expect(res.status(), `Grant access failed for ${email}`).toBe(200);
  }

  async expectCreateCourseForbidden(title: string): Promise<void> {
    const res = await this.request.post("/api/courses", {
      headers: this.headers,
      data: { title, published: true },
    });
    expect(res.status(), "Student should receive 403 on POST /api/courses").toBe(
      403,
    );
  }

  async expectCoursePublicStatus(
    courseId: string,
    expectedStatus: 200 | 404,
  ): Promise<void> {
    const res = await this.request.get(`/api/courses/${courseId}`);
    expect(res.status()).toBe(expectedStatus);
  }
}
