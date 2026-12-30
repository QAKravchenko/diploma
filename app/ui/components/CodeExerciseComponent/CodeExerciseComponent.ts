import { expect, type Locator } from "@playwright/test";
import { BaseComponent } from "../BaseComponent";
import { CodeExerciseComponentLocators } from "./CodeExerciseComponentLocators";
import { CODE_EXERCISE_TEXTS } from "./CodeExerciseComponentTexts";

export class CodeExerciseComponent extends BaseComponent {
  private readonly locators: CodeExerciseComponentLocators;

  constructor(root: Locator) {
    super(root);
    this.locators = new CodeExerciseComponentLocators(root);
  }

  async run(
    code: string,
    outcome: "pass" | "wrong" | "syntax-error" | "timeout",
  ): Promise<void> {
    await this.locators.codeTextarea.fill(code);
    await this.locators.runCodeButton.click();

    if (outcome === "pass") {
      await expect(this.locators.codeResults).toContainText("✓ Тест 3");
    } else if (outcome === "wrong") {
      await expect(this.locators.codeResults).toContainText("✗ Тест 1");
    } else if (outcome === "timeout") {
      await expect(this.locators.exerciseAlert).toHaveText(
        CODE_EXERCISE_TEXTS.timeoutError,
        { timeout: 10_000 },
      );
    } else {
      await expect(this.locators.exerciseAlert).toBeVisible();
    }
  }

  async expectPassed(): Promise<void> {
    await expect(this.locators.passedBadge).toBeVisible();
  }
}
