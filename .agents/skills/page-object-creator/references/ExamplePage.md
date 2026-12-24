# Example Page Object (`dojo.lms.e2e`)

Reference matching `pages/BasePage.ts` and `pages/SignInPage.ts`.

## `pages/BasePage.ts`

```ts
import { expect, type Page } from "@playwright/test";
import { Header } from "./components/Header";

export abstract class BasePage {
  readonly header: Header;

  constructor(
    protected readonly page: Page,
    protected readonly url: string,
  ) {
    this.header = new Header(page);
  }

  async open(): Promise<void> {
    await this.page.goto(this.url);
  }

  async reload(): Promise<void> {
    await this.page.reload();
  }
}
```

## `pages/SignInPage.ts`

```ts
import { expect, type Locator, type Page } from "@playwright/test";
import { BasePage } from "./BasePage";

export class SignInPage extends BasePage {
  private readonly heading: Locator;
  private readonly emailInput: Locator;
  private readonly passwordInput: Locator;
  private readonly submitButton: Locator;
  private readonly errorAlert: Locator;

  constructor(page: Page) {
    super(page, "/sign-in");
    this.heading = page.getByRole("heading", {
      name: "Увійти до навчання",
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

  async signIn(email: string, password: string): Promise<void> {
    await this.emailInput.fill(email);
    await this.passwordInput.fill(password);

    const responsePromise = this.page.waitForResponse(
      (res) =>
        res.url().includes("/api/auth/sign-in") &&
        res.request().method() === "POST",
    );
    await this.submitButton.click();
    expect((await responsePromise).status()).toBe(200);
    await expect(this.page).toHaveURL(/\/dashboard$/);
  }

  async expectOpened(): Promise<void> {
    await expect(this.page).toHaveURL(/\/sign-in$/);
    await expect(this.heading).toBeVisible();
  }
}
```
