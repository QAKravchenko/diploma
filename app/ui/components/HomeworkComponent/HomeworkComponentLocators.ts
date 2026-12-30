import type { Locator } from "@playwright/test";

export class HomeworkComponentLocators {
  readonly input: Locator;
  readonly submitButton: Locator;
  readonly resubmitButton: Locator;
  readonly panel: Locator;
  readonly acceptedBadge: Locator;

  constructor(root: Locator) {
    this.input = root.getByRole("textbox", {
      name: "Відповідь або посилання",
      exact: true,
    });
    this.submitButton = root.getByRole("button", {
      name: "Надіслати роботу",
      exact: true,
    });
    this.resubmitButton = root.getByRole("button", {
      name: "Надіслати повторно",
      exact: true,
    });
    this.panel = root.locator(".panel");
    this.acceptedBadge = root.getByText("✓ Домашнє завдання зараховано", {
      exact: true,
    });
  }
}
