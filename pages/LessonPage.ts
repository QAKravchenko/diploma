import { readFileSync } from "node:fs";
import { expect, type Locator, type Page } from "@playwright/test";
import { BasePage } from "./BasePage";

export class LessonPage extends BasePage {
  private readonly chapterHeading: Locator;
  private readonly chapterLinks: Locator;
  private readonly attachmentLinks: Locator;
  private readonly exercisesTab: Locator;
  private readonly homeworkTab: Locator;
  private readonly markReadButton: Locator;
  private readonly nextChapterLink: Locator;
  private readonly prevChapterLink: Locator;
  private readonly quizCheckButton: Locator;
  private readonly codeTextarea: Locator;
  private readonly runCodeButton: Locator;
  private readonly codeResults: Locator;
  private readonly exerciseAlert: Locator;
  private readonly homeworkInput: Locator;
  private readonly homeworkPanel: Locator;

  constructor(page: Page) {
    super(page, "/learn");
    this.chapterHeading = page.locator(".player > article > h1");
    this.chapterLinks = page.locator('aside.chapter-nav a[href^="/learn/"]');
    this.attachmentLinks = page.locator(
      'aside.chapter-nav a[href*="/attachments/"]',
    );
    this.exercisesTab = page.getByRole("tab", { name: "Вправи", exact: true });
    this.homeworkTab = page.getByRole("tab", { name: "ДЗ", exact: true });
    this.markReadButton = page.getByRole("button", {
      name: "Позначити як прочитане",
      exact: true,
    });
    this.nextChapterLink = page.getByRole("link", {
      name: "Наступний розділ →",
      exact: true,
    });
    this.prevChapterLink = page.getByRole("link", {
      name: "← Попередній розділ",
      exact: true,
    });
    this.quizCheckButton = page.getByRole("button", {
      name: "Перевірити відповідь",
      exact: true,
    });
    this.codeTextarea = page.getByRole("textbox", {
      name: "JavaScript",
      exact: true,
    });
    this.runCodeButton = page.getByRole("button", {
      name: "Запустити тести",
      exact: true,
    });
    this.codeResults = page.locator("pre.code-results");
    this.exerciseAlert = page.locator("article.panel").getByRole("alert");
    this.homeworkInput = page.getByRole("textbox", {
      name: "Відповідь або посилання",
      exact: true,
    });
    this.homeworkPanel = page.locator("#panel-homework .panel");
  }

  async openLesson(courseId: string, chapterId: string): Promise<void> {
    await this.page.goto(`/learn/${courseId}/${chapterId}`);
  }

  async expectChapterTitle(title: string): Promise<void> {
    await expect(this.chapterHeading).toHaveText(title);
  }

  async expectSidebarChapters(expectedTitles: string[]): Promise<void> {
    await expect(this.chapterLinks).toHaveCount(expectedTitles.length);
    for (let i = 0; i < expectedTitles.length; i += 1) {
      await expect(this.chapterLinks.nth(i)).toContainText(expectedTitles[i]);
    }
  }

  async expectChapterHidden(title: string): Promise<void> {
    await expect(this.chapterLinks.filter({ hasText: title })).toHaveCount(0);
  }

  async goToNextChapter(): Promise<void> {
    await this.nextChapterLink.click();
  }

  async goToPreviousChapter(): Promise<void> {
    await this.prevChapterLink.click();
  }

  async markNotesRead(): Promise<void> {
    await this.markReadButton.click();
    await expect(
      this.page.getByText("✓ Конспект прочитано", { exact: true }),
    ).toBeVisible();
  }

  async openExercises(): Promise<void> {
    await this.exercisesTab.click();
  }

  async openHomework(): Promise<void> {
    await this.homeworkTab.click();
  }

  async submitQuiz(optionLabel: string, expectPass: boolean): Promise<void> {
    await this.page.getByLabel(optionLabel, { exact: true }).check();

    const responsePromise = this.page.waitForResponse(
      (res) =>
        /\/exercises\/[^/]+\/attempt$/.test(res.url()) &&
        res.request().method() === "POST",
    );
    await this.quizCheckButton.click();
    const res = await responsePromise;
    expect(res.status()).toBe(200);
    expect(((await res.json()) as { passed: boolean }).passed).toBe(expectPass);

    const expectedText = expectPass
      ? "✓ Правильно!"
      : "Відповідь неправильна. Спробуйте ще раз.";
    await expect(this.page.getByText(expectedText, { exact: true })).toBeVisible();
  }

  async expectExercisePassed(): Promise<void> {
    await expect(
      this.page.locator("article.panel").getByText("✓ Виконано", { exact: true }),
    ).toBeVisible();
  }

  async runJavaScript(
    code: string,
    outcome: "pass" | "wrong" | "syntax-error" | "timeout",
  ): Promise<void> {
    await this.codeTextarea.fill(code);
    await this.runCodeButton.click();

    if (outcome === "pass") {
      await expect(this.codeResults).toContainText("✓ Тест 3");
    } else if (outcome === "wrong") {
      await expect(this.codeResults).toContainText("✗ Тест 1");
    } else if (outcome === "timeout") {
      await expect(this.exerciseAlert).toHaveText(
        "Час виконання перевищено (5 секунд)",
        { timeout: 10_000 },
      );
    } else {
      await expect(this.exerciseAlert).toBeVisible();
    }
  }

  async submitHomework(content: string, resubmit = false): Promise<void> {
    await this.homeworkInput.fill(content);
    const label = resubmit ? "Надіслати повторно" : "Надіслати роботу";
    await this.page.getByRole("button", { name: label, exact: true }).click();
    await expect(this.homeworkPanel).toContainText("Очікує перевірки");
  }

  async expectHomeworkRevision(feedback: string): Promise<void> {
    await expect(this.homeworkPanel).toContainText("Потрібне доопрацювання");
    await expect(this.homeworkPanel).toContainText(feedback);
  }

  async expectHomeworkAccepted(): Promise<void> {
    await expect(this.homeworkPanel).toContainText("Зараховано");
    await expect(
      this.page.getByText("✓ Домашнє завдання зараховано", { exact: true }),
    ).toBeVisible();
  }

  async downloadFileAndVerify(
    fileName: string,
    expectedContent: string,
  ): Promise<void> {
    const link = this.attachmentLinks.filter({ hasText: fileName });
    await expect(link).toBeVisible();

    const downloadPromise = this.page.waitForEvent("download");
    await link.click();
    const download = await downloadPromise;

    expect(download.suggestedFilename()).toBe(fileName);
    expect(await download.failure()).toBeNull();
    const path = await download.path();
    expect(path).toBeTruthy();
    if (path) {
      expect(readFileSync(path, "utf8")).toBe(expectedContent);
    }
  }
}
