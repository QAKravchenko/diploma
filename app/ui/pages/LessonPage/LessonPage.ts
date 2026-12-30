import { readFileSync } from "node:fs";
import { expect, type Page } from "@playwright/test";
import { BasePage } from "../BasePage";
import { LessonPageLocators } from "./LessonPageLocators";
import { LESSON_TEXTS } from "./LessonPageTexts";

export class LessonPage extends BasePage {
  private readonly locators: LessonPageLocators;

  constructor(page: Page) {
    super(page, "/learn");
    this.locators = new LessonPageLocators(page);
  }

  async openLesson(courseId: string, chapterId: string): Promise<void> {
    await this.page.goto(`/learn/${courseId}/${chapterId}`);
  }

  async expectChapterTitle(title: string): Promise<void> {
    await expect(this.locators.chapterHeading).toHaveText(title);
  }

  async expectSidebarChapters(expectedTitles: string[]): Promise<void> {
    await expect(this.locators.chapterLinks).toHaveCount(expectedTitles.length);
    for (let i = 0; i < expectedTitles.length; i += 1) {
      await expect(this.locators.chapterLinks.nth(i)).toContainText(
        expectedTitles[i],
      );
    }
  }

  async expectChapterHidden(title: string): Promise<void> {
    await expect(
      this.locators.chapterLinks.filter({ hasText: title }),
    ).toHaveCount(0);
  }

  async goToNextChapter(): Promise<void> {
    await this.locators.nextChapterLink.click();
  }

  async goToPreviousChapter(): Promise<void> {
    await this.locators.prevChapterLink.click();
  }

  async markNotesRead(): Promise<void> {
    await this.locators.markReadButton.click();
    await expect(
      this.page.getByText(LESSON_TEXTS.notesReadBadge, { exact: true }),
    ).toBeVisible();
  }

  async openExercises(): Promise<void> {
    await this.locators.exercisesTab.click();
  }

  async openHomework(): Promise<void> {
    await this.locators.homeworkTab.click();
  }

  async submitQuiz(optionLabel: string, expectPass: boolean): Promise<void> {
    await this.page.getByLabel(optionLabel, { exact: true }).check();

    const responsePromise = this.page.waitForResponse(
      (res) =>
        /\/exercises\/[^/]+\/attempt$/.test(res.url()) &&
        res.request().method() === "POST",
    );
    await this.locators.quizCheckButton.click();
    const res = await responsePromise;
    expect(res.status()).toBe(200);
    expect(((await res.json()) as { passed: boolean }).passed).toBe(expectPass);

    const expectedText = expectPass
      ? LESSON_TEXTS.quizCorrectMessage
      : LESSON_TEXTS.quizWrongMessage;
    await expect(
      this.page.getByText(expectedText, { exact: true }),
    ).toBeVisible();
  }

  async expectExercisePassed(): Promise<void> {
    await expect(
      this.page
        .locator("article.panel")
        .getByText(LESSON_TEXTS.exercisePassedBadge, { exact: true }),
    ).toBeVisible();
  }

  async runJavaScript(
    code: string,
    outcome: "pass" | "wrong" | "syntax-error" | "timeout",
  ): Promise<void> {
    await this.locators.codeTextarea.fill(code);
    await this.locators.runCodeButton.click();

    if (outcome === "pass") {
      await expect(this.locators.codeResults).toContainText("✓ Тест 3");
    } else if (outcome === "wrong") {
      await expect(this.locators.codeResults).toContainText("✗ Тест 1");
    } else if (outcome === "timeout") {
      await expect(this.locators.exerciseAlert).toHaveText(
        LESSON_TEXTS.jsTimeoutError,
        { timeout: 10_000 },
      );
    } else {
      await expect(this.locators.exerciseAlert).toBeVisible();
    }
  }

  async submitHomework(content: string, resubmit = false): Promise<void> {
    await this.locators.homeworkInput.fill(content);
    const label = resubmit ? "Надіслати повторно" : "Надіслати роботу";
    await this.page.getByRole("button", { name: label, exact: true }).click();
    await expect(this.locators.homeworkPanel).toContainText(
      LESSON_TEXTS.homeworkPendingStatus,
    );
  }

  async expectHomeworkRevision(feedback: string): Promise<void> {
    await expect(this.locators.homeworkPanel).toContainText(
      LESSON_TEXTS.homeworkRevisionStatus,
    );
    await expect(this.locators.homeworkPanel).toContainText(feedback);
  }

  async expectHomeworkAccepted(): Promise<void> {
    await expect(this.locators.homeworkPanel).toContainText(
      LESSON_TEXTS.homeworkAcceptedStatus,
    );
    await expect(
      this.page.getByText(LESSON_TEXTS.homeworkAcceptedBadge, { exact: true }),
    ).toBeVisible();
  }

  async downloadFileAndVerify(
    fileName: string,
    expectedContent: string,
  ): Promise<void> {
    const link = this.locators.attachmentLinks.filter({ hasText: fileName });
    await expect(link).toBeVisible();

    const downloadPromise = this.page.waitForEvent("download");
    await link.click();
    const download = await downloadPromise;

    expect(download.suggestedFilename()).toBe(fileName);
    expect(await download.failure()).toBeNull();
    const filePath = await download.path();
    expect(filePath).toBeTruthy();
    if (filePath) {
      expect(readFileSync(filePath, "utf8")).toBe(expectedContent);
    }
  }
}
