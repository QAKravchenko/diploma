# Example Component (`pages/components/Header.ts`)

Singleton shared component scoped to `this.root` and composed inside `BasePage`.

```ts
import { expect, type Locator, type Page } from "@playwright/test";

export class Header {
  private readonly root: Locator;
  private readonly adminLink: Locator;
  private readonly signOutButton: Locator;
  private readonly userName: Locator;

  constructor(private readonly page: Page) {
    this.root = page.locator("header");
    this.adminLink = this.root.getByRole("link", {
      name: "Керування курсами",
      exact: true,
    });
    this.signOutButton = this.root.getByRole("button", {
      name: "Вийти",
      exact: true,
    });
    this.userName = this.root.locator(".username");
  }

  async signOut(): Promise<void> {
    const responsePromise = this.page.waitForResponse(
      (res) =>
        res.url().includes("/api/auth/sign-out") &&
        res.request().method() === "POST",
    );
    await this.signOutButton.click();
    expect((await responsePromise).status()).toBe(200);
    await expect(this.page).toHaveURL(/\/sign-in$/);
  }

  async expectSignedInAs(name: string): Promise<void> {
    await expect(this.userName).toHaveText(name);
    await expect(this.signOutButton).toBeVisible();
  }

  async expectAdminLinkHidden(): Promise<void> {
    await expect(this.adminLink).toHaveCount(0);
  }
}
```
