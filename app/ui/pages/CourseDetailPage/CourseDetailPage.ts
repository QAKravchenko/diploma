import { expect, type Page } from "@playwright/test";
import { BasePage } from "../BasePage";
import { CourseDetailPageLocators } from "./CourseDetailPageLocators";

export class CourseDetailPage extends BasePage {
  private readonly locators: CourseDetailPageLocators;

  constructor(page: Page) {
    super(page, "/courses");
    this.locators = new CourseDetailPageLocators(page);
  }

  async openCourse(courseId: string): Promise<void> {
    await this.page.goto(`/courses/${courseId}`);
  }

  async enroll(): Promise<void> {
    const responsePromise = this.page.waitForResponse(
      (res) =>
        /\/api\/courses\/[^/]+\/enroll$/.test(res.url()) &&
        res.request().method() === "POST",
    );
    await this.locators.enrollButton.click();
    expect((await responsePromise).status()).toBe(200);
    await expect(this.locators.startLearningLink).toBeVisible();
  }

  async goToLearning(): Promise<void> {
    await this.locators.startLearningLink.click();
    await expect(this.page).toHaveURL(/\/learn\/[^/]+\/[^/]+$/);
  }
}
