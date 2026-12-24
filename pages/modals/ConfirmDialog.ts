import { expect, type Page } from "@playwright/test";

export class ConfirmDialog {
  constructor(private readonly page: Page) {}

  async acceptDuring(
    action: () => Promise<void>,
    expectedText?: string,
  ): Promise<void> {
    let dialogMessage = "";
    let wasShown = false;

    this.page.once("dialog", async (dialog) => {
      wasShown = true;
      dialogMessage = dialog.message();
      await dialog.accept();
    });

    await action();
    expect(wasShown, "Expected confirmation dialog to appear").toBe(true);
    if (expectedText) {
      expect(dialogMessage).toContain(expectedText);
    }
  }
}
