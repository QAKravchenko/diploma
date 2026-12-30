import { expect, type Page } from "@playwright/test";
import type { InvalidRegistrationCase, UserCredentials } from "@data";
import { BasePage } from "../BasePage";
import { SignUpPageLocators } from "./SignUpPageLocators";
import { SIGN_UP_TEXTS } from "./SignUpPageTexts";

export class SignUpPage extends BasePage {
  private readonly locators: SignUpPageLocators;

  constructor(page: Page) {
    super(page, "/sign-up");
    this.locators = new SignUpPageLocators(page);
  }

  async register(user: UserCredentials): Promise<void> {
    await this.locators.nameInput.fill(user.name);
    await this.locators.emailInput.fill(user.email);
    await this.locators.passwordInput.fill(user.password);

    const responsePromise = this.page.waitForResponse(
      (res) =>
        res.url().includes("/api/auth/sign-up") &&
        res.request().method() === "POST",
    );
    await this.locators.submitButton.click();
    expect((await responsePromise).status()).toBe(201);
    await expect(this.page).toHaveURL(/\/dashboard$/);
  }

  async expectDuplicateRegistration(user: UserCredentials): Promise<void> {
    await this.locators.nameInput.fill(user.name);
    await this.locators.emailInput.fill(user.email);
    await this.locators.passwordInput.fill(user.password);

    const responsePromise = this.page.waitForResponse(
      (res) =>
        res.url().includes("/api/auth/sign-up") &&
        res.request().method() === "POST",
    );
    await this.locators.submitButton.click();
    expect((await responsePromise).status()).toBe(409);
    await expect(this.locators.errorAlert).toHaveText(
      SIGN_UP_TEXTS.duplicateEmailError,
    );
  }

  async expectInvalidRegistration(
    testCase: InvalidRegistrationCase,
  ): Promise<void> {
    await this.locators.nameInput.fill(testCase.name);
    await this.locators.emailInput.fill(testCase.email);
    await this.locators.passwordInput.fill(testCase.password);

    const isClientValid = await this.locators.form.evaluate(
      (f: HTMLFormElement) => f.checkValidity(),
    );

    if (!isClientValid) {
      await this.locators.submitButton.click();
      await expect(this.page).toHaveURL(/\/sign-up$/);
      expect(
        await this.locators.form.locator("input:invalid").count(),
      ).toBeGreaterThan(0);
      return;
    }

    const responsePromise = this.page.waitForResponse(
      (res) =>
        res.url().includes("/api/auth/sign-up") &&
        res.request().method() === "POST",
    );
    await this.locators.submitButton.click();
    expect((await responsePromise).status()).toBe(400);
    await expect(this.locators.errorAlert).toContainText(
      testCase.expectedError,
    );
  }
}
