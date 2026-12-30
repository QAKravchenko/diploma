import { expect, type Page } from "@playwright/test";
import { BasePage } from "../BasePage";
import { AdminCoursesPageLocators } from "./AdminCoursesPageLocators";

export class AdminCoursesPage extends BasePage {
  private readonly locators: AdminCoursesPageLocators;

  constructor(page: Page) {
    super(page, "/admin/courses");
    this.locators = new AdminCoursesPageLocators(page);
  }

  async createCourse(input: {
    title: string;
    description: string;
    category: string;
    published?: boolean;
  }): Promise<string> {
    await this.locators.titleInput.fill(input.title);
    await this.locators.descriptionInput.fill(input.description);
    await this.locators.categoryInput.fill(input.category);
    if (input.published) {
      await this.locators.publishedCheckbox.check();
    } else {
      await this.locators.publishedCheckbox.uncheck();
    }

    const responsePromise = this.page.waitForResponse(
      (res) =>
        /\/api\/courses$/.test(res.url()) && res.request().method() === "POST",
    );
    await this.locators.createButton.click();
    const res = await responsePromise;
    expect(res.status()).toBe(201);
    const { id } = (await res.json()) as { id: string };
    await expect(this.page).toHaveURL(new RegExp(`/admin/courses/${id}$`));
    return id;
  }

  async expectCourseNotListed(title: string): Promise<void> {
    await expect(this.locators.listItems.filter({ hasText: title })).toHaveCount(
      0,
    );
  }
}
