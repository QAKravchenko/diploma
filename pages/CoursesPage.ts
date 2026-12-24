import { expect, type Locator, type Page } from "@playwright/test";
import { BasePage } from "./BasePage";

export class CoursesPage extends BasePage {
  private readonly searchInput: Locator;
  private readonly categorySelect: Locator;
  private readonly searchButton: Locator;
  private readonly resetLink: Locator;
  private readonly cards: Locator;
  private readonly emptyMessage: Locator;

  constructor(page: Page) {
    super(page, "/courses");
    this.searchInput = page.getByLabel("Пошук", { exact: true });
    this.categorySelect = page.locator('select[name="category"]');
    this.searchButton = page.getByRole("button", {
      name: "Знайти",
      exact: true,
    });
    this.resetLink = page.getByRole("link", { name: "Скинути", exact: true });
    this.cards = page.locator("article.card");
    this.emptyMessage = page.getByText(
      "Курсів не знайдено. Спробуйте інший запит.",
    );
  }

  async filter(options: { query?: string; category?: string }): Promise<void> {
    if (options.query !== undefined) {
      await this.searchInput.fill(options.query);
    }
    if (options.category !== undefined) {
      await this.categorySelect.selectOption(options.category);
    }
    await this.searchButton.click();
  }

  async resetFilters(): Promise<void> {
    await this.resetLink.click();
    await expect(this.page).toHaveURL(/\/courses$/);
  }

  async expectCourseVisible(title: string): Promise<void> {
    await expect(
      this.cards.filter({
        has: this.page.getByRole("heading", { name: title, exact: true }),
      }),
    ).toBeVisible();
  }

  async expectEmptyState(): Promise<void> {
    await expect(this.emptyMessage).toBeVisible();
    await expect(this.cards).toHaveCount(0);
  }
}
