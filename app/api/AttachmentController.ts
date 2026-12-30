import { expect, type APIRequestContext } from "@playwright/test";
import type { FilePayload } from "@data";

export class AttachmentController {
  constructor(
    private readonly request: APIRequestContext,
    private readonly origin: string,
  ) {}

  private get headers() {
    return { Origin: this.origin };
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
}
