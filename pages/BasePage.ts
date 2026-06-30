import { type Page, type Locator, expect } from '@playwright/test';

export abstract class BasePage {
  constructor(protected readonly page: Page) {}

  abstract goto(): Promise<void>;

  protected async waitForReady(): Promise<void> {
    await this.page.waitForLoadState('networkidle');
  }

  protected link(name: string | RegExp): Locator {
    return this.page.getByRole('link', { name });
  }

  protected button(name: string | RegExp): Locator {
    return this.page.getByRole('button', { name });
  }

  protected cell(text: string | RegExp): Locator {
    return this.page.getByRole('cell', { name: text });
  }

  async assertOnPage(urlPattern: string | RegExp): Promise<void> {
    await expect(this.page).toHaveURL(urlPattern, { timeout: 15000 });
  }

  async assertVisible(locator: Locator, timeout = 10000): Promise<void> {
    await expect(locator).toBeVisible({ timeout });
  }

  async assertText(locator: Locator, text: string | RegExp): Promise<void> {
    await expect(locator).toContainText(text, { timeout: 10000 });
  }

  async navigate(menuLabel: string | RegExp): Promise<void> {
    await this.link(menuLabel)
      .or(this.page.getByRole('menuitem', { name: menuLabel }))
      .or(this.page.locator('a, li').filter({ hasText: menuLabel }))
      .first()
      .click();
    await this.waitForReady();
  }

  async selectFromDropdown(label: string | RegExp, value: string): Promise<void> {
    await this.page.getByLabel(label).selectOption(value);
  }

  async fillField(label: string | RegExp, value: string): Promise<void> {
    await this.page.getByLabel(label).fill(value);
  }

  async submitForm(): Promise<void> {
    await this.button(/submit|save|confirm/i).click();
  }

  async assertSuccessNotification(): Promise<void> {
    await expect(
      this.page.getByText(/success|saved|submitted|approved/i).first()
    ).toBeVisible({ timeout: 15000 });
  }

  async assertErrorNotification(): Promise<void> {
    await expect(
      this.page.getByText(/error|failed|invalid|required/i).first()
    ).toBeVisible({ timeout: 10000 });
  }

  async assertTableHasRow(text: string | RegExp): Promise<void> {
    await expect(
      this.page.locator('table').getByText(text).first()
    ).toBeVisible({ timeout: 10000 });
  }

  async searchTable(query: string): Promise<void> {
    const searchInput = this.page
      .getByPlaceholder(/search/i)
      .or(this.page.getByLabel(/search/i))
      .first();
    await searchInput.fill(query);
    await searchInput.press('Enter');
    await this.waitForReady();
  }

  async clickTableAction(rowText: string, action: string | RegExp): Promise<void> {
    const row = this.page.locator('tr').filter({ hasText: rowText }).first();
    await row.getByRole('button', { name: action })
      .or(row.getByRole('link', { name: action }))
      .first()
      .click();
  }

  async paginate(direction: 'next' | 'prev'): Promise<void> {
    const label = direction === 'next' ? /next/i : /prev|previous/i;
    await this.button(label).or(this.link(label)).first().click();
    await this.waitForReady();
  }
}
