import type { Locator } from "@playwright/test";

export class HeaderComponentLocators {
  readonly adminLink: Locator;
  readonly signOutButton: Locator;
  readonly userName: Locator;

  constructor(root: Locator) {
    this.adminLink = root.getByRole("link", {
      name: "Керування курсами",
      exact: true,
    });
    this.signOutButton = root.getByRole("button", {
      name: "Вийти",
      exact: true,
    });
    this.userName = root.locator(".username");
  }
}
