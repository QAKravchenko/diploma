import { expect, type Locator, type Page } from "@playwright/test";
import type { FilePayload } from "@data";
import { BasePage } from "./BasePage";
import { ConfirmDialog } from "./modals/ConfirmDialog";

export class AdminCourseDetailPage extends BasePage {
  private readonly confirmDialog: ConfirmDialog;
  private readonly heading: Locator;
  private readonly courseForm: Locator;
  private readonly chapterItems: Locator;
  private readonly studentEmailInput: Locator;
  private readonly addStudentButton: Locator;
  private readonly rosterItems: Locator;
  private readonly fileSection: Locator;
  private readonly deleteCourseButton: Locator;

  constructor(page: Page) {
    super(page, "/admin/courses");
    this.confirmDialog = new ConfirmDialog(page);
    this.heading = page.getByRole("heading", { level: 1 });
    this.courseForm = page.locator("form").filter({
      has: page.getByRole("button", { name: "Зберегти курс", exact: true }),
    });
    this.chapterItems = page.locator("ol.list li");
    this.studentEmailInput = page.getByLabel("Email студента", { exact: true });
    this.addStudentButton = page.getByRole("button", {
      name: "Додати учасника",
      exact: true,
    });
    this.rosterItems = page.locator("aside ul.list li");
    this.fileSection = page.locator("section.panel").filter({
      has: page.getByRole("heading", { name: "Матеріали курсу", exact: true }),
    });
    this.deleteCourseButton = page.getByRole("button", {
      name: "Видалити курс",
      exact: true,
    });
  }

  async openCourse(courseId: string): Promise<void> {
    await this.page.goto(`/admin/courses/${courseId}`);
  }

  async updateCourse(options: {
    title?: string;
    published?: boolean;
  }): Promise<void> {
    if (options.title !== undefined) {
      await this.courseForm
        .getByLabel("Назва курсу", { exact: true })
        .fill(options.title);
    }
    if (options.published !== undefined) {
      const checkbox = this.courseForm.getByLabel("Опубліковано", {
        exact: true,
      });
      if (options.published) {
        await checkbox.check();
      } else {
        await checkbox.uncheck();
      }
    }
    await this.courseForm
      .getByRole("button", { name: "Зберегти курс", exact: true })
      .click();
    await expect(this.courseForm.getByRole("status")).toHaveText("Збережено");
    if (options.title !== undefined) {
      await expect(this.heading).toHaveText(options.title);
    }
  }

  async moveChapterUp(title: string): Promise<void> {
    await this.page
      .getByRole("button", { name: `↑ ${title}`, exact: true })
      .click();
  }

  async expectChapterOrder(expectedTitles: string[]): Promise<void> {
    await expect(this.chapterItems).toHaveCount(expectedTitles.length);
    for (let i = 0; i < expectedTitles.length; i += 1) {
      await expect(this.chapterItems.nth(i)).toContainText(expectedTitles[i]);
    }
  }

  async addStudent(email: string): Promise<void> {
    await this.studentEmailInput.fill(email);
    await this.addStudentButton.click();
    await expect(this.rosterItems.filter({ hasText: email })).toBeVisible();
  }

  async revokeStudent(email: string): Promise<void> {
    const row = this.rosterItems.filter({ hasText: email });
    await this.confirmDialog.acceptDuring(async () => {
      await row
        .getByRole("button", { name: "Відкликати доступ", exact: true })
        .click();
    }, email);
    await expect(row).toHaveCount(0);
  }

  async uploadFile(file: FilePayload): Promise<void> {
    await this.fileSection.getByLabel("Файл до 5 MB", { exact: true }).setInputFiles({
      name: file.name,
      mimeType: file.mimeType,
      buffer: Buffer.from(file.content),
    });

    const responsePromise = this.page.waitForResponse(
      (res) =>
        res.url().includes("/attachments") && res.request().method() === "POST",
    );
    await this.fileSection
      .getByRole("button", { name: "Додати файл", exact: true })
      .click();
    expect((await responsePromise).status()).toBe(201);
    await expect(
      this.fileSection.getByRole("link", { name: file.name, exact: true }),
    ).toBeVisible();
  }

  async uploadInvalidFile(
    file: FilePayload,
    expectedError: string,
  ): Promise<void> {
    await this.fileSection.getByLabel("Файл до 5 MB", { exact: true }).setInputFiles({
      name: file.name,
      mimeType: file.mimeType,
      buffer: Buffer.from(file.content),
    });

    const responsePromise = this.page.waitForResponse(
      (res) =>
        res.url().includes("/attachments") && res.request().method() === "POST",
    );
    await this.fileSection
      .getByRole("button", { name: "Додати файл", exact: true })
      .click();
    expect((await responsePromise).status()).toBe(400);
    await expect(this.fileSection.getByRole("alert")).toHaveText(expectedError);
  }

  async deleteCourse(): Promise<void> {
    await this.confirmDialog.acceptDuring(async () => {
      await this.deleteCourseButton.click();
    }, "Видалити курс");
    await expect(this.page).toHaveURL(/\/admin\/courses$/);
  }
}
