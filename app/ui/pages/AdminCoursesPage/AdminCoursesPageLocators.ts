import type { Locator, Page } from "@playwright/test";
import { BaseLocator } from "../BaseLocator";

export class AdminCoursesPageLocators extends BaseLocator {
  readonly titleInput: Locator;
  readonly descriptionInput: Locator;
  readonly categoryInput: Locator;
  readonly publishedCheckbox: Locator;
  readonly createButton: Locator;
  readonly listItems: Locator;

  constructor(page: Page) {
    super(page);
    this.titleInput = page.getByLabel("Назва курсу", { exact: true });
    this.descriptionInput = page.getByLabel("Опис курсу (Markdown)", {
      exact: true,
    });
    this.categoryInput = page.getByLabel("Категорія", { exact: true });
    this.publishedCheckbox = page.getByLabel("Опубліковано", { exact: true });
    this.createButton = page.getByRole("button", {
      name: "Створити курс",
      exact: true,
    });
    this.listItems = page.locator("ul.list li");
  }
}
