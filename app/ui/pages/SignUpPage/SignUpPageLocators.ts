import type { Locator, Page } from "@playwright/test";
import { BaseLocator } from "../BaseLocator";

export class SignUpPageLocators extends BaseLocator {
  readonly form: Locator;
  readonly nameInput: Locator;
  readonly emailInput: Locator;
  readonly passwordInput: Locator;
  readonly submitButton: Locator;
  readonly errorAlert: Locator;

  constructor(page: Page) {
    super(page);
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
}
