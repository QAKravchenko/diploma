import type { Locator, Page } from "@playwright/test";
import { BaseLocator } from "../BaseLocator";

export class AdminCourseDetailPageLocators extends BaseLocator {
  readonly heading: Locator;
  readonly courseForm: Locator;
  readonly chapterItems: Locator;
  readonly studentEmailInput: Locator;
  readonly addStudentButton: Locator;
  readonly rosterItems: Locator;
  readonly fileSection: Locator;
  readonly deleteCourseButton: Locator;

  constructor(page: Page) {
    super(page);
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
}
