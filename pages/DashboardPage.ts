import { expect, type Locator, type Page } from "@playwright/test";
import { BasePage } from "./BasePage";

export class DashboardPage extends BasePage {
  private readonly heading: Locator;
  private readonly greeting: Locator;
  private readonly emptyMessage: Locator;
  private readonly cards: Locator;

  constructor(page: Page) {
    super(page, "/dashboard");
    this.heading = page.getByRole("heading", {
      name: "Моє навчання",
      exact: true,
    });
    this.greeting = page.locator("main p.muted").first();
    this.emptyMessage = page.getByText("Ви ще не записані на курси.");
    this.cards = page.locator("article.card");
  }

  async expectOpened(userName?: string): Promise<void> {
    await expect(this.page).toHaveURL(/\/dashboard$/);
    await expect(this.heading).toBeVisible();
    if (userName) {
      await expect(this.greeting).toContainText(userName);
    }
  }

  async expectEmptyState(): Promise<void> {
    await expect(this.emptyMessage).toBeVisible();
  }

  async expectCourseProgress(
    title: string,
    percent: number,
    status: "У процесі" | "Завершено",
  ): Promise<void> {
    const card = this.cards.filter({
      has: this.page.getByRole("heading", { name: title, exact: true }),
    });
    await expect(card).toBeVisible();
    await expect(card.locator("span.mono")).toHaveText(`${percent}%`);
    await expect(card.locator(".badge")).toHaveText(status);
  }
}
