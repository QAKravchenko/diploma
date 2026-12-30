import { expect, type Page } from "@playwright/test";
import { BasePage } from "../BasePage";
import { DashboardPageLocators } from "./DashboardPageLocators";

export class DashboardPage extends BasePage {
  private readonly locators: DashboardPageLocators;

  constructor(page: Page) {
    super(page, "/dashboard");
    this.locators = new DashboardPageLocators(page);
  }

  async expectOpened(userName?: string): Promise<void> {
    await expect(this.page).toHaveURL(/\/dashboard$/);
    await expect(this.locators.heading).toBeVisible();
    if (userName) {
      await expect(this.locators.greeting).toContainText(userName);
    }
  }

  async expectEmptyState(): Promise<void> {
    await expect(this.locators.emptyMessage).toBeVisible();
  }

  async expectCourseProgress(
    title: string,
    percent: number,
    status: "У процесі" | "Завершено",
  ): Promise<void> {
    const card = this.locators.cards.filter({
      has: this.page.getByRole("heading", { name: title, exact: true }),
    });
    await expect(card).toBeVisible();
    await expect(card.locator("span.mono")).toHaveText(`${percent}%`);
    await expect(card.locator(".badge")).toHaveText(status);
  }
}
