import { expect, type Locator, type Page } from "@playwright/test";
import { BasePage } from "./BasePage";

export class CourseDetailPage extends BasePage {
  private readonly enrollButton: Locator;
  private readonly startLearningLink: Locator;

  constructor(page: Page) {
    super(page, "/courses");
    this.enrollButton = page.getByRole("button", {
      name: "Записатися на курс",
      exact: true,
    });
    this.startLearningLink = page.getByRole("link", {
      name: "Перейти до навчання",
      exact: true,
    });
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
    await this.enrollButton.click();
    expect((await responsePromise).status()).toBe(200);
    await expect(this.startLearningLink).toBeVisible();
  }

  async goToLearning(): Promise<void> {
    await this.startLearningLink.click();
    await expect(this.page).toHaveURL(/\/learn\/[^/]+\/[^/]+$/);
  }
}
