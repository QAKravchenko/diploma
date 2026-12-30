import { expect, type APIRequestContext } from "@playwright/test";

export class ChapterController {
  constructor(
    private readonly request: APIRequestContext,
    private readonly origin: string,
  ) {}

  private get headers() {
    return { Origin: this.origin };
  }

  async createChapter(
    courseId: string,
    input: {
      title: string;
      notes?: string;
      homework?: string;
      published?: boolean;
    },
  ): Promise<string> {
    const res = await this.request.post(`/api/courses/${courseId}/chapters`, {
      headers: this.headers,
      data: {
        title: input.title,
        notes: input.notes ?? "Конспект тестового розділу.",
        homework: input.homework ?? "",
        published: input.published ?? true,
      },
    });
    expect(res.status(), `Create chapter failed: ${input.title}`).toBe(201);
    return ((await res.json()) as { id: string }).id;
  }

  async expectChapterStatus(
    courseId: string,
    chapterId: string,
    status: 200 | 403,
  ): Promise<void> {
    const res = await this.request.get(
      `/api/courses/${courseId}/chapters/${chapterId}`,
    );
    expect(res.status()).toBe(status);
  }
}
