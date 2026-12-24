# Example Modal / Dialog (`pages/modals/ConfirmDialog.ts`)

Wrapper for native `window.confirm(...)` dialogs composed inside `AdminCourseDetailPage`.

```ts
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
```

## Usage inside a Page Object

```ts
async deleteCourse(): Promise<void> {
  await this.confirmDialog.acceptDuring(async () => {
    await this.deleteCourseButton.click();
  }, "Видалити курс");
  await expect(this.page).toHaveURL(/\/admin\/courses$/);
}
```
