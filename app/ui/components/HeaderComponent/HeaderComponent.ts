import { expect, type Locator, type Page } from "@playwright/test";
import { BaseComponent } from "../BaseComponent";
import { HeaderComponentLocators } from "./HeaderComponentLocators";

export class HeaderComponent extends BaseComponent {
  private readonly locators: HeaderComponentLocators;

  constructor(
    root: Locator,
    private readonly page: Page,
  ) {
    super(root);
    this.locators = new HeaderComponentLocators(root);
  }

  async signOut(): Promise<void> {
    const responsePromise = this.page.waitForResponse(
      (res) =>
        res.url().includes("/api/auth/sign-out") &&
        res.request().method() === "POST",
    );
    await this.locators.signOutButton.click();
    expect((await responsePromise).status()).toBe(200);
    await expect(this.page).toHaveURL(/\/sign-in$/);
  }

  async expectSignedInAs(name: string): Promise<void> {
    await expect(this.locators.userName).toHaveText(name);
    await expect(this.locators.signOutButton).toBeVisible();
  }

  async expectAdminLinkHidden(): Promise<void> {
    await expect(this.locators.adminLink).toHaveCount(0);
  }
}
