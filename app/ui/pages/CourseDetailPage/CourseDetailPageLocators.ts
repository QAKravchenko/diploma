import type { Locator, Page } from "@playwright/test";
import { BaseLocator } from "../BaseLocator";

export class CourseDetailPageLocators extends BaseLocator {
  readonly enrollButton: Locator;
  readonly startLearningLink: Locator;

  constructor(page: Page) {
    super(page);
    this.enrollButton = page.getByRole("button", {
      name: "Записатися на курс",
      exact: true,
    });
    this.startLearningLink = page.getByRole("link", {
      name: "Перейти до навчання",
      exact: true,
    });
  }
}
