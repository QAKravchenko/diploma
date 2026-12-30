import { readFileSync } from "node:fs";
import { expect, type Page } from "@playwright/test";
import {
  CodeExerciseComponent,
  HomeworkComponent,
  QuizComponent,
} from "../../components";
import { BasePage } from "../BasePage";
import { LessonPageLocators } from "./LessonPageLocators";
import { LESSON_TEXTS } from "./LessonPageTexts";

export class LessonPage extends BasePage {
  private readonly locators: LessonPageLocators;
  readonly quiz: QuizComponent;
  readonly codeExercise: CodeExerciseComponent;
  readonly homework: HomeworkComponent;

  constructor(page: Page) {
    super(page, "/learn");
    this.locators = new LessonPageLocators(page);
    this.quiz = new QuizComponent(this.locators.exercisePanel, page);
    this.codeExercise = new CodeExerciseComponent(this.locators.exercisePanel);
    this.homework = new HomeworkComponent(this.locators.homeworkRoot);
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

  async expectDownloadedFileContent(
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
