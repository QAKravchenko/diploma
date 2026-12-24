import { expect, type Locator, type Page } from "@playwright/test";
import { BasePage } from "./BasePage";

export class AdminCoursesPage extends BasePage {
  private readonly titleInput: Locator;
  private readonly descriptionInput: Locator;
  private readonly categoryInput: Locator;
  private readonly publishedCheckbox: Locator;
  private readonly createButton: Locator;
  private readonly listItems: Locator;

  constructor(page: Page) {
    super(page, "/admin/courses");
    this.titleInput = page.getByLabel("Назва курсу", { exact: true });
    this.descriptionInput = page.getByLabel("Опис курсу (Markdown)", {
      exact: true,
    });
    this.categoryInput = page.getByLabel("Категорія", { exact: true });
    this.publishedCheckbox = page.getByLabel("Опубліковано", { exact: true });
    this.createButton = page.getByRole("button", {
      name: "Створити курс",
      exact: true,
    });
    this.listItems = page.locator("ul.list li");
  }

  async createCourse(input: {
    title: string;
    description: string;
    category: string;
    published?: boolean;
  }): Promise<string> {
    await this.titleInput.fill(input.title);
    await this.descriptionInput.fill(input.description);
    await this.categoryInput.fill(input.category);
    if (input.published) {
      await this.publishedCheckbox.check();
    } else {
      await this.publishedCheckbox.uncheck();
    }

    const responsePromise = this.page.waitForResponse(
      (res) =>
        /\/api\/courses$/.test(res.url()) && res.request().method() === "POST",
    );
    await this.createButton.click();
    const res = await responsePromise;
    expect(res.status()).toBe(201);
    const { id } = (await res.json()) as { id: string };
    await expect(this.page).toHaveURL(new RegExp(`/admin/courses/${id}$`));
    return id;
  }

  async expectCourseNotListed(title: string): Promise<void> {
    await expect(this.listItems.filter({ hasText: title })).toHaveCount(0);
  }
}
