import type { Locator } from "@playwright/test";

export class QuizComponentLocators {
  readonly checkButton: Locator;
  readonly passedBadge: Locator;

  constructor(root: Locator) {
    this.checkButton = root.getByRole("button", {
      name: "Перевірити відповідь",
      exact: true,
    });
    this.passedBadge = root.getByText("✓ Виконано", { exact: true });
  }
}
