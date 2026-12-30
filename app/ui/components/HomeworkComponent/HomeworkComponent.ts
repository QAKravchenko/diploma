import { expect, type Locator } from "@playwright/test";
import { BaseComponent } from "../BaseComponent";
import { HomeworkComponentLocators } from "./HomeworkComponentLocators";
import { HOMEWORK_TEXTS } from "./HomeworkComponentTexts";

export class HomeworkComponent extends BaseComponent {
  private readonly locators: HomeworkComponentLocators;

  constructor(root: Locator) {
    super(root);
    this.locators = new HomeworkComponentLocators(root);
  }

  async submit(content: string, resubmit = false): Promise<void> {
    await this.locators.input.fill(content);
    const button = resubmit
      ? this.locators.resubmitButton
      : this.locators.submitButton;
    await button.click();
    await expect(this.locators.panel).toContainText(
      HOMEWORK_TEXTS.pendingStatus,
    );
  }

  async expectRevision(feedback: string): Promise<void> {
    await expect(this.locators.panel).toContainText(
      HOMEWORK_TEXTS.revisionStatus,
    );
    await expect(this.locators.panel).toContainText(feedback);
  }

  async expectAccepted(): Promise<void> {
    await expect(this.locators.panel).toContainText(
      HOMEWORK_TEXTS.acceptedStatus,
    );
    await expect(this.locators.acceptedBadge).toBeVisible();
  }
}
