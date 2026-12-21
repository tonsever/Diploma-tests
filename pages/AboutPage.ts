import { Page, Locator } from '@playwright/test';

/**
 * Страница «О проекте» (about.html).
 * Минимальный POM: нужен для сценария навигации (TC-09).
 * Все локаторы хранятся только внутри этого класса (правило POM, см. AGENTS.md).
 */
export class AboutPage {
  readonly page: Page;

  // --- Локаторы (только здесь!) ---

  /** Заголовок страницы «О проекте» (h3.client__title) */
  readonly pageTitle: Locator;
  /** Ссылка меню шапки «Главная» (в DOM header идет раньше footer → .first() детерминирован) */
  readonly navHomeLink: Locator;
  /** Ссылка меню шапки «О проекте» (активная) */
  readonly navAboutLink: Locator;

  constructor(page: Page) {
    this.page = page;
    this.pageTitle = page.locator('.client__title');
    this.navHomeLink = page.getByRole('link', { name: 'Главная' }).first();
    this.navAboutLink = page.getByRole('link', { name: 'О проекте' }).first();
  }

  // --- Навигация ---

  /** Открыть страницу «О проекте» напрямую (относительный путь → /Diploma/about.html) */
  async open(): Promise<void> {
    await this.page.goto('about.html');
  }

  /** Вернуться на главную через меню шапки */
  async goHome(): Promise<void> {
    await this.navHomeLink.click();
  }
}