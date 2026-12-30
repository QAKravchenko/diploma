import { expect, type APIRequestContext } from "@playwright/test";

export class ReviewController {
  constructor(
    private readonly request: APIRequestContext,
    private readonly origin: string,
  ) {}

  private get headers() {
    return { Origin: this.origin };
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
    expect(
      match,
      "Could not find homework submission ID on admin course page",
    ).toBeTruthy();
    if (!match) {
      throw new Error(
        "Could not find homework submission ID on admin course page",
      );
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
