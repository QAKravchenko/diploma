import type { Locator, Page } from "@playwright/test";
import { BaseLocator } from "../BaseLocator";
import { COURSES_TEXTS } from "./CoursesPageTexts";

export class CoursesPageLocators extends BaseLocator {
  readonly searchInput: Locator;
  readonly categorySelect: Locator;
  readonly searchButton: Locator;
  readonly resetLink: Locator;
  readonly cards: Locator;
  readonly emptyMessage: Locator;

  constructor(page: Page) {
    super(page);
    this.searchInput = page.getByLabel("Пошук", { exact: true });
    this.categorySelect = page.locator('select[name="category"]');
    this.searchButton = page.getByRole("button", {
      name: "Знайти",
      exact: true,
    });
    this.resetLink = page.getByRole("link", { name: "Скинути", exact: true });
    this.cards = page.locator("article.card");
    this.emptyMessage = page.getByText(COURSES_TEXTS.emptyCatalogMessage);
  }
}
