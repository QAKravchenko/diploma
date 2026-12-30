import { expect, type Locator, type Page } from "@playwright/test";
import { BaseComponent } from "../BaseComponent";
import { QuizComponentLocators } from "./QuizComponentLocators";
import { QUIZ_TEXTS } from "./QuizComponentTexts";

export class QuizComponent extends BaseComponent {
  private readonly locators: QuizComponentLocators;

  constructor(
    root: Locator,
    private readonly page: Page,
  ) {
    super(root);
    this.locators = new QuizComponentLocators(root);
  }

  async submit(optionLabel: string, expectPass: boolean): Promise<void> {
    await this.root.getByLabel(optionLabel, { exact: true }).check();

    const responsePromise = this.page.waitForResponse(
      (res) =>
        /\/exercises\/[^/]+\/attempt$/.test(res.url()) &&
        res.request().method() === "POST",
    );
    await this.locators.checkButton.click();
    const res = await responsePromise;
    expect(res.status()).toBe(200);
    expect(((await res.json()) as { passed: boolean }).passed).toBe(expectPass);

    const expectedText = expectPass
      ? QUIZ_TEXTS.correctMessage
      : QUIZ_TEXTS.wrongMessage;
    await expect(
      this.root.getByText(expectedText, { exact: true }),
    ).toBeVisible();
  }

  async expectPassed(): Promise<void> {
    await expect(this.locators.passedBadge).toBeVisible();
  }
}
