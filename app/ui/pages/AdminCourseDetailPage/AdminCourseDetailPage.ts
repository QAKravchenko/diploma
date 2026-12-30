import { expect, type Page } from "@playwright/test";
import type { FilePayload } from "@data";
import { ConfirmDialog } from "../../modals";
import { BasePage } from "../BasePage";
import { AdminCourseDetailPageLocators } from "./AdminCourseDetailPageLocators";
import { ADMIN_COURSE_TEXTS } from "./AdminCourseDetailPageTexts";

export class AdminCourseDetailPage extends BasePage {
  private readonly locators: AdminCourseDetailPageLocators;
  private readonly confirmDialog: ConfirmDialog;

  constructor(page: Page) {
    super(page, "/admin/courses");
    this.locators = new AdminCourseDetailPageLocators(page);
    this.confirmDialog = new ConfirmDialog(page);
  }

  async openCourse(courseId: string): Promise<void> {
    await this.page.goto(`/admin/courses/${courseId}`);
  }

  async updateCourse(options: {
    title?: string;
    published?: boolean;
  }): Promise<void> {
    if (options.title !== undefined) {
      await this.locators.courseForm
        .getByLabel("Назва курсу", { exact: true })
        .fill(options.title);
    }
    if (options.published !== undefined) {
      const checkbox = this.locators.courseForm.getByLabel("Опубліковано", {
        exact: true,
      });
      if (options.published) {
        await checkbox.check();
      } else {
        await checkbox.uncheck();
      }
    }
    await this.locators.courseForm
      .getByRole("button", { name: "Зберегти курс", exact: true })
      .click();
    await expect(this.locators.courseForm.getByRole("status")).toHaveText(
      ADMIN_COURSE_TEXTS.savedStatus,
    );
    if (options.title !== undefined) {
      await expect(this.locators.heading).toHaveText(options.title);
    }
  }

  async moveChapterUp(title: string): Promise<void> {
    await this.page
      .getByRole("button", { name: `↑ ${title}`, exact: true })
      .click();
  }

  async expectChapterOrder(expectedTitles: string[]): Promise<void> {
    await expect(this.locators.chapterItems).toHaveCount(expectedTitles.length);
    for (let i = 0; i < expectedTitles.length; i += 1) {
      await expect(this.locators.chapterItems.nth(i)).toContainText(
        expectedTitles[i],
      );
    }
  }

  async addStudent(email: string): Promise<void> {
    await this.locators.studentEmailInput.fill(email);
    await this.locators.addStudentButton.click();
    await expect(
      this.locators.rosterItems.filter({ hasText: email }),
    ).toBeVisible();
  }

  async revokeStudent(email: string): Promise<void> {
    const row = this.locators.rosterItems.filter({ hasText: email });
    await this.confirmDialog.acceptDuring(async () => {
      await row
        .getByRole("button", { name: "Відкликати доступ", exact: true })
        .click();
    }, email);
    await expect(row).toHaveCount(0);
  }

  async uploadFile(file: FilePayload): Promise<void> {
    await this.locators.fileSection
      .getByLabel("Файл до 5 MB", { exact: true })
      .setInputFiles({
        name: file.name,
        mimeType: file.mimeType,
        buffer: Buffer.from(file.content),
      });

    const responsePromise = this.page.waitForResponse(
      (res) =>
        res.url().includes("/attachments") && res.request().method() === "POST",
    );
    await this.locators.fileSection
      .getByRole("button", { name: "Додати файл", exact: true })
      .click();
    expect((await responsePromise).status()).toBe(201);
    await expect(
      this.locators.fileSection.getByRole("link", {
        name: file.name,
        exact: true,
      }),
    ).toBeVisible();
  }

  async uploadInvalidFile(
    file: FilePayload,
    expectedError: string,
  ): Promise<void> {
    await this.locators.fileSection
      .getByLabel("Файл до 5 MB", { exact: true })
      .setInputFiles({
        name: file.name,
        mimeType: file.mimeType,
        buffer: Buffer.from(file.content),
      });

    const responsePromise = this.page.waitForResponse(
      (res) =>
        res.url().includes("/attachments") && res.request().method() === "POST",
    );
    await this.locators.fileSection
      .getByRole("button", { name: "Додати файл", exact: true })
      .click();
    expect((await responsePromise).status()).toBe(400);
    await expect(this.locators.fileSection.getByRole("alert")).toHaveText(
      expectedError,
    );
  }

  async deleteCourse(): Promise<void> {
    await this.confirmDialog.acceptDuring(async () => {
      await this.locators.deleteCourseButton.click();
    }, ADMIN_COURSE_TEXTS.deleteCourseConfirm);
    await expect(this.page).toHaveURL(/\/admin\/courses$/);
  }
}
