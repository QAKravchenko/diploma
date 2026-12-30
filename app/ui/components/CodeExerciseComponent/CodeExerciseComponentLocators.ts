import type { Locator } from "@playwright/test";

export class CodeExerciseComponentLocators {
  readonly codeTextarea: Locator;
  readonly runCodeButton: Locator;
  readonly codeResults: Locator;
  readonly exerciseAlert: Locator;
  readonly passedBadge: Locator;

  constructor(root: Locator) {
    this.codeTextarea = root.getByRole("textbox", {
      name: "JavaScript",
      exact: true,
    });
    this.runCodeButton = root.getByRole("button", {
      name: "Запустити тести",
      exact: true,
    });
    this.codeResults = root.locator("pre.code-results");
    this.exerciseAlert = root.getByRole("alert");
    this.passedBadge = root.getByText("✓ Виконано", { exact: true });
  }
}
