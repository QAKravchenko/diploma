import { expect, type Locator, type Page } from "@playwright/test";
import type { InvalidRegistrationCase, UserCredentials } from "@data";
import { BasePage } from "./BasePage";

export class SignUpPage extends BasePage {
  private readonly form: Locator;
  private readonly nameInput: Locator;
  private readonly emailInput: Locator;
  private readonly passwordInput: Locator;
  private readonly submitButton: Locator;
  private readonly errorAlert: Locator;

  constructor(page: Page) {
    super(page, "/sign-up");
    this.form = page.locator("main form");
    this.nameInput = page.getByLabel("Ім’я", { exact: true });
    this.emailInput = page.getByLabel("Email", { exact: true });
    this.passwordInput = page.getByLabel("Пароль", { exact: true });
    this.submitButton = page.getByRole("button", {
      name: "Зареєструватися",
      exact: true,
    });
    this.errorAlert = page.locator("main").getByRole("alert");
  }

  async register(user: UserCredentials): Promise<void> {
    await this.nameInput.fill(user.name);
    await this.emailInput.fill(user.email);
    await this.passwordInput.fill(user.password);

    const responsePromise = this.page.waitForResponse(
      (res) =>
        res.url().includes("/api/auth/sign-up") &&
        res.request().method() === "POST",
    );
    await this.submitButton.click();
    expect((await responsePromise).status()).toBe(201);
    await expect(this.page).toHaveURL(/\/dashboard$/);
  }

  async registerExpectDuplicate(user: UserCredentials): Promise<void> {
    await this.nameInput.fill(user.name);
    await this.emailInput.fill(user.email);
    await this.passwordInput.fill(user.password);

    const responsePromise = this.page.waitForResponse(
      (res) =>
        res.url().includes("/api/auth/sign-up") &&
        res.request().method() === "POST",
    );
    await this.submitButton.click();
    expect((await responsePromise).status()).toBe(409);
    await expect(this.errorAlert).toHaveText("Цей email уже зареєстровано");
  }

  async submitInvalidCase(testCase: InvalidRegistrationCase): Promise<void> {
    await this.nameInput.fill(testCase.name);
    await this.emailInput.fill(testCase.email);
    await this.passwordInput.fill(testCase.password);

    const isClientValid = await this.form.evaluate((f: HTMLFormElement) =>
      f.checkValidity(),
    );

    if (!isClientValid) {
      await this.submitButton.click();
      await expect(this.page).toHaveURL(/\/sign-up$/);
      expect(await this.form.locator("input:invalid").count()).toBeGreaterThan(0);
      return;
    }

    const responsePromise = this.page.waitForResponse(
      (res) =>
        res.url().includes("/api/auth/sign-up") &&
        res.request().method() === "POST",
    );
    await this.submitButton.click();
    expect((await responsePromise).status()).toBe(400);
    await expect(this.errorAlert).toContainText(testCase.expectedError);
  }
}
