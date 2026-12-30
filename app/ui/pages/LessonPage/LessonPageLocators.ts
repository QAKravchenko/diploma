import type { Locator, Page } from "@playwright/test";
import { BaseLocator } from "../BaseLocator";

export class LessonPageLocators extends BaseLocator {
  readonly chapterHeading: Locator;
  readonly chapterLinks: Locator;
  readonly attachmentLinks: Locator;
  readonly exercisesTab: Locator;
  readonly homeworkTab: Locator;
  readonly markReadButton: Locator;
  readonly nextChapterLink: Locator;
  readonly prevChapterLink: Locator;
  readonly quizCheckButton: Locator;
  readonly codeTextarea: Locator;
  readonly runCodeButton: Locator;
  readonly codeResults: Locator;
  readonly exerciseAlert: Locator;
  readonly homeworkInput: Locator;
  readonly homeworkPanel: Locator;

  constructor(page: Page) {
    super(page);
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
}
