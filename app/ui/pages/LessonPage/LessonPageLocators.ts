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
  readonly exercisePanel: Locator;
  readonly homeworkRoot: Locator;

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
    this.exercisePanel = page.locator("article.panel");
    this.homeworkRoot = page.locator("#panel-homework");
  }
}
