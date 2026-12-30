import { expect, type Page } from "@playwright/test";
import { BasePage } from "../BasePage";
import { SignInPageLocators } from "./SignInPageLocators";
import { SIGN_IN_TEXTS } from "./SignInPageTexts";

export class SignInPage extends BasePage {
  private readonly locators: SignInPageLocators;

  constructor(page: Page) {
    super(page, "/sign-in");
    this.locators = new SignInPageLocators(page);
  }

  async signIn(email: string, password: string): Promise<void> {
    await this.locators.emailInput.fill(email);
    await this.locators.passwordInput.fill(password);

    const responsePromise = this.page.waitForResponse(
      (res) =>
        res.url().includes("/api/auth/sign-in") &&
        res.request().method() === "POST",
    );
    await this.locators.submitButton.click();
    const response = await responsePromise;

    expect(response.status()).toBe(200);
    await expect(this.page).toHaveURL(/\/dashboard$/);
  }

  async expectInvalidCredentials(
    email: string,
    password: string,
  ): Promise<void> {
    await this.locators.emailInput.fill(email);
    await this.locators.passwordInput.fill(password);

    const responsePromise = this.page.waitForResponse(
      (res) =>
        res.url().includes("/api/auth/sign-in") &&
        res.request().method() === "POST",
    );
    await this.locators.submitButton.click();
    expect((await responsePromise).status()).toBe(401);
    await expect(this.locators.errorAlert).toHaveText(
      SIGN_IN_TEXTS.invalidCredentialsError,
    );
  }

  async expectOpened(): Promise<void> {
    await expect(this.page).toHaveURL(/\/sign-in$/);
    await expect(this.locators.heading).toBeVisible();
  }
}
