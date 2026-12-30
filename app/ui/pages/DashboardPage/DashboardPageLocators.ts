import type { Locator, Page } from "@playwright/test";
import { BaseLocator } from "../BaseLocator";
import { DASHBOARD_TEXTS } from "./DashboardPageTexts";

export class DashboardPageLocators extends BaseLocator {
  readonly heading: Locator;
  readonly greeting: Locator;
  readonly emptyMessage: Locator;
  readonly cards: Locator;

  constructor(page: Page) {
    super(page);
    this.heading = page.getByRole("heading", {
      name: DASHBOARD_TEXTS.heading,
      exact: true,
    });
    this.greeting = page.locator("main p.muted").first();
    this.emptyMessage = page.getByText(DASHBOARD_TEXTS.emptyState);
    this.cards = page.locator("article.card");
  }
}
