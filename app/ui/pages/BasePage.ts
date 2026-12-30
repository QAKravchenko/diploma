import { expect, type Page } from "@playwright/test";
import { HeaderComponent } from "../components";

export abstract class BasePage {
  readonly header: HeaderComponent;

  constructor(
    protected readonly page: Page,
    protected readonly url: string,
  ) {
    this.header = new HeaderComponent(page.locator("header"), page);
  }

  async open(): Promise<void> {
    await this.page.goto(this.url);
  }

  async reload(): Promise<void> {
    await this.page.reload();
  }

  async expectSessionCookieAttributes(): Promise<void> {
    const cookies = await this.page.context().cookies();
    const session = cookies.find((c) => c.name === "dojo_session");
    expect(session, "dojo_session cookie should exist").toBeDefined();
    expect(session?.httpOnly).toBe(true);
    expect(session?.sameSite).toBe("Lax");
    expect(session?.value.length).toBeGreaterThan(30);
  }

  async expectNoSessionCookie(): Promise<void> {
    const cookies = await this.page.context().cookies();
    expect(cookies.find((c) => c.name === "dojo_session")).toBeUndefined();
  }
}
