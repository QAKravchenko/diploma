import { expect, type APIRequestContext } from "@playwright/test";
import type {
  CodeData,
  FilePayload,
  QuizData,
  UserCredentials,
} from "@data";

export class LmsApiClient {
  constructor(
    private readonly request: APIRequestContext,
    private readonly origin: string,
  ) {}

  private get headers() {
    return { Origin: this.origin };
  }

  async signIn(email: string, password: string): Promise<void> {
    const res = await this.request.post("/api/auth/sign-in", {
      headers: this.headers,
      data: { email, password },
    });
    expect(res.status(), `API sign-in failed for ${email}`).toBe(200);
  }

  async signUp(user: UserCredentials): Promise<void> {
    const res = await this.request.post("/api/auth/sign-up", {
      headers: this.headers,
      data: { name: user.name, email: user.email, password: user.password },
    });
    expect(res.status(), `API sign-up failed for ${user.email}`).toBe(201);
  }

  async isSessionActive(): Promise<boolean> {
    const res = await this.request.get("/dashboard", { maxRedirects: 0 });
    return res.status() === 200;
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

  async createQuiz(
    courseId: string,
    chapterId: string,
    quiz: QuizData,
  ): Promise<void> {
    const res = await this.request.post(
      `/api/courses/${courseId}/chapters/${chapterId}/exercises`,
      {
        headers: this.headers,
        data: {
          title: quiz.title,
          kind: "QUIZ",
          prompt: quiz.prompt,
          options: quiz.options,
          answer: quiz.correctIndex,
        },
      },
    );
    expect(res.status(), "Create quiz failed").toBe(201);
  }

  async createCodeExercise(
    courseId: string,
    chapterId: string,
    exercise: CodeData,
  ): Promise<void> {
    const res = await this.request.post(
      `/api/courses/${courseId}/chapters/${chapterId}/exercises`,
      {
        headers: this.headers,
        data: {
          title: exercise.title,
          kind: "CODE",
          prompt: exercise.prompt,
          starter: exercise.starter,
          tests: exercise.tests,
        },
      },
    );
    expect(res.status(), "Create code exercise failed").toBe(201);
  }

  async grantAccess(courseId: string, email: string): Promise<void> {
    const res = await this.request.post(`/api/courses/${courseId}/students`, {
      headers: this.headers,
      data: { email },
    });
    expect(res.status(), `Grant access failed for ${email}`).toBe(200);
  }

  async uploadFile(courseId: string, file: FilePayload): Promise<string> {
    const res = await this.request.post(
      `/api/courses/${courseId}/attachments`,
      {
        headers: this.headers,
        multipart: {
          file: {
            name: file.name,
            mimeType: file.mimeType,
            buffer: Buffer.from(file.content),
          },
        },
      },
    );
    expect(res.status(), `Upload failed for ${file.name}`).toBe(201);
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

  async expectFileStatus(
    courseId: string,
    fileId: string,
    status: 200 | 403,
  ): Promise<void> {
    const res = await this.request.get(
      `/api/courses/${courseId}/attachments/${fileId}`,
    );
    expect(res.status()).toBe(status);
  }

  async expectFileContent(
    courseId: string,
    fileId: string,
    expectedContent: string,
  ): Promise<void> {
    const res = await this.request.get(
      `/api/courses/${courseId}/attachments/${fileId}`,
    );
    expect(res.status()).toBe(200);
    expect(res.headers()["content-disposition"]).toContain("attachment;");
    expect(await res.text()).toBe(expectedContent);
  }

  async reviewHomework(
    courseId: string,
    status: "REVISION" | "ACCEPTED",
    feedback: string,
  ): Promise<void> {
    const pageRes = await this.request.get(`/admin/courses/${courseId}`);
    expect(pageRes.status()).toBe(200);
    const html = await pageRes.text();
    const match = html.match(
      new RegExp(`/api/courses/${courseId}/reviews/([a-zA-Z0-9-]+)`),
    );
    expect(match, "Could not find homework submission ID on admin course page").toBeTruthy();
    if (!match) {
      throw new Error("Could not find homework submission ID on admin course page");
    }

    const submissionId = match[1];
    const reviewRes = await this.request.patch(
      `/api/courses/${courseId}/reviews/${submissionId}`,
      {
        headers: this.headers,
        data: { status, feedback },
      },
    );
    expect(reviewRes.status(), `Homework review (${status}) failed`).toBe(200);
  }
}
