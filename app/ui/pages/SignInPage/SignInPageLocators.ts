import type { Locator, Page } from "@playwright/test";
import { BaseLocator } from "../BaseLocator";
import { SIGN_IN_TEXTS } from "./SignInPageTexts";

export class SignInPageLocators extends BaseLocator {
  readonly heading: Locator;
  readonly emailInput: Locator;
  readonly passwordInput: Locator;
  readonly submitButton: Locator;
  readonly errorAlert: Locator;

  constructor(page: Page) {
    super(page);
    this.heading = page.getByRole("heading", {
      name: SIGN_IN_TEXTS.heading,
      exact: true,
    });
    this.emailInput = page.getByLabel("Email", { exact: true });
    this.passwordInput = page.getByLabel("Пароль", { exact: true });
    this.submitButton = page.getByRole("button", {
      name: "Увійти",
      exact: true,
    });
    this.errorAlert = page.locator("main").getByRole("alert");
  }
}
