import { expect, type Page } from "@playwright/test";
import { BasePage } from "../BasePage";
import { CoursesPageLocators } from "./CoursesPageLocators";

export class CoursesPage extends BasePage {
  private readonly locators: CoursesPageLocators;

  constructor(page: Page) {
    super(page, "/courses");
    this.locators = new CoursesPageLocators(page);
  }

  async filter(options: { query?: string; category?: string }): Promise<void> {
    if (options.query !== undefined) {
      await this.locators.searchInput.fill(options.query);
    }
    if (options.category !== undefined) {
      await this.locators.categorySelect.selectOption(options.category);
    }
    await this.locators.searchButton.click();
  }

  async resetFilters(): Promise<void> {
    await this.locators.resetLink.click();
    await expect(this.page).toHaveURL(/\/courses$/);
  }

  async expectCourseVisible(title: string): Promise<void> {
    await expect(
      this.locators.cards.filter({
        has: this.page.getByRole("heading", { name: title, exact: true }),
      }),
    ).toBeVisible();
  }

  async expectEmptyState(): Promise<void> {
    await expect(this.locators.emptyMessage).toBeVisible();
    await expect(this.locators.cards).toHaveCount(0);
  }
}
